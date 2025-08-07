# apps/data/views.py
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Core, GeoSpecial, UploadSession, FileUpload
from apps.authe.models import User
from .serializers import CoreSerializer, GeoSpecialSerializer
import pandas as pd
import logging
from django.db import transaction, models
from django.utils.timezone import make_aware
from datetime import datetime
import pytz
import uuid

logger = logging.getLogger(__name__)


class SessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        """Create a new upload session"""
        name = request.data.get('name', f"Session {datetime.now().strftime('%Y-%m-%d %H:%M')}")
        description = request.data.get('description', '')

        session = UploadSession.objects.create(
            user=request.user,
            name=name,
            description=description
        )

        return Response({
            'id': session.id,
            'name': session.name,
            'description': session.description,
            'created_at': session.created_at
        }, status=status.HTTP_201_CREATED)

    def get(self, request):
        """Get all sessions for the current user"""
        sessions = UploadSession.objects.filter(user=request.user)

        # Simple serialization
        data = [{
            'id': session.id,
            'name': session.name,
            'description': session.description,
            'created_at': session.created_at,
            'updated_at': session.updated_at,
            'file_count': session.files.count()
        } for session in sessions]

        return Response(data)


class SessionDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        """Get session details and stats"""
        try:
            session = UploadSession.objects.get(id=session_id, user=request.user)
        except UploadSession.DoesNotExist:
            return Response({'error': 'Session not found'}, status=status.HTTP_404_NOT_FOUND)

        files = session.files.all()

        # Get stats for visualization
        core_count = Core.objects.filter(file_upload__session=session).count()
        geo_count = GeoSpecial.objects.filter(file_upload__session=session).count()

        data = {
            'id': session.id,
            'name': session.name,
            'description': session.description,
            'created_at': session.created_at,
            'updated_at': session.updated_at,
            'files': [{
                'id': f.id,
                'file_name': f.file_name,
                'file_type': f.file_type,
                'processed_records': f.processed_records,
                'created_at': f.created_at
            } for f in files],
            'stats': {
                'total_files': files.count(),
                'core_records': core_count,
                'geo_records': geo_count
            }
        }

        return Response(data)


class UploadToSessionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, session_id):
        try:
            session = UploadSession.objects.get(id=session_id, user=request.user)
        except UploadSession.DoesNotExist:
            return Response({'error': 'Session not found'}, status=status.HTTP_404_NOT_FOUND)

        file = request.FILES.get('file')
        data_type = request.data.get('type', 'all')

        if not file:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Create file upload record
            file_upload = FileUpload.objects.create(
                session=session,
                file_name=file.name,
                file_type=data_type
            )

            # Process the file
            file.seek(0)
            result = {}

            if data_type in ['core', 'all']:
                result['core'] = self._process_core_data(file, file_upload)
                file.seek(0)

            if data_type in ['geo', 'all']:
                result['geo'] = self._process_geo_data(file, file_upload)

            # Update session's last modified time
            session.save()  # This will update the auto_now field

            return Response(result, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def _process_core_data(self, file, file_upload):
        """Process and save core data from CSV file"""
        total_records = 0

        with transaction.atomic():
            for chunk_df in pd.read_csv(file, chunksize=5000):
                # Clean and standardize column names
                chunk_df.columns = chunk_df.columns.str.lower().str.strip()

                # Convert timestamps if needed
                if 'timestamp' in chunk_df.columns:
                    chunk_df['timestamp'] = pd.to_datetime(chunk_df['timestamp'])

                # Create records
                core_records = []
                for _, row in chunk_df.iterrows():
                    core_records.append(Core(
                        id=uuid.uuid4(),
                        timestamp=row.get('timestamp'),
                        ap_id=row.get('ap_id'),
                        device_id=row.get('device_id'),
                        action_type=row.get('action_type'),
                        file_upload=file_upload  # Link to file upload
                    ))

                # Bulk create
                Core.objects.bulk_create(core_records, batch_size=1000)
                total_records += len(core_records)

            # Update file upload record
            file_upload.processed_records += total_records
            file_upload.save()

        return {'message': f'Successfully processed {total_records} core records'}

    def _process_geo_data(self, file, file_upload):
        """Process and save geo special data from CSV file"""
        total_records = 0
        updated_records = 0

        try:
            with transaction.atomic():
                for chunk_df in pd.read_csv(file, chunksize=5000):
                    # Clean and standardize column names
                    chunk_df.columns = chunk_df.columns.str.lower().str.strip()

                    # Create records
                    for _, row in chunk_df.iterrows():
                        ap_id = row.get('ap_id')

                        # Check if record with this ap_id already exists
                        existing_record = GeoSpecial.objects.filter(
                            ap_id=ap_id,
                            file_upload__session=file_upload.session
                        ).first()

                        if existing_record:
                            # Update existing record
                            existing_record.ap_coordinate = row.get('ap_coordinate', existing_record.ap_coordinate)
                            existing_record.location_geo_information = row.get(
                                'location_geo_information', existing_record.location_geo_information)
                            existing_record.location_geo_type = row.get(
                                'location_geo_type', existing_record.location_geo_type)
                            existing_record.location_feature = row.get(
                                'location_feature', existing_record.location_feature)
                            existing_record.location_id = row.get('location_id', existing_record.location_id)
                            existing_record.save()
                            updated_records += 1
                        else:
                            # Create new record
                            new_record = GeoSpecial(
                                id=uuid.uuid4(),
                                ap_id=ap_id,
                                ap_coordinate=row.get('ap_coordinate', ''),
                                location_geo_information=row.get('location_geo_information', ''),
                                location_geo_type=row.get('location_geo_type', ''),
                                location_feature=row.get('location_feature', ''),
                                location_id=row.get('location_id', ''),
                                file_upload=file_upload  # Link to file upload
                            )
                            new_record.save()
                            total_records += 1

                # Update file upload record
                file_upload.processed_records += (total_records + updated_records)
                file_upload.save()

            return {
                'message': f'Successfully processed {total_records} new geo records and updated {updated_records} existing records'
            }
        except Exception as e:
            # Re-raise with more context
            raise Exception(f"Error processing geo data: {str(e)}")


class SessionVisualizationDataView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, session_id):
        """Get data for visualization for a specific session"""
        try:
            session = UploadSession.objects.get(id=session_id, user=request.user)
        except UploadSession.DoesNotExist:
            return Response({'error': 'Session not found'}, status=status.HTTP_404_NOT_FOUND)

        # Get query parameters
        viz_type = request.query_params.get('type', 'all')

        if viz_type == 'core':
            return self._get_core_viz_data(session)
        elif viz_type == 'geo':
            return self._get_geo_viz_data(session)
        else:
            # Combine both
            core_data = self._get_core_viz_data(session).data
            geo_data = self._get_geo_viz_data(session).data

            return Response({
                'core': core_data,
                'geo': geo_data
            })

    def _get_core_viz_data(self, session):
        """Get core data for visualization"""
        # Get core records for this session
        core_records = Core.objects.filter(file_upload__session=session)

        # Example: Get counts by action type
        action_counts = core_records.values('action_type').annotate(
            count=models.Count('id')
        ).order_by('-count')

        # Example: Get time series data by hour
        time_series = core_records.extra({
            'hour': "date_trunc('hour', timestamp)"
        }).values('hour').annotate(
            count=models.Count('id')
        ).order_by('hour')

        # Example: Get counts by AP
        ap_counts = core_records.values('ap_id').annotate(
            count=models.Count('id')
        ).order_by('-count')[:10]  # Top 10 APs

        # Example: Get counts by device
        device_counts = core_records.values('device_id').annotate(
            count=models.Count('id')
        ).order_by('-count')[:10]  # Top 10 devices

        return Response({
            'action_counts': list(action_counts),
            'time_series': list(time_series),
            'ap_counts': list(ap_counts),
            'device_counts': list(device_counts)
        })

    def _get_geo_viz_data(self, session):
        """Get geo data for visualization"""
        # Get geo records for this session
        geo_records = GeoSpecial.objects.filter(file_upload__session=session)

        # Example: Get counts by location type
        location_counts = geo_records.values('location_geo_type').annotate(
            count=models.Count('id')
        ).order_by('-count')

        # Get all geo points for map visualization
        geo_points = geo_records.values(
            'ap_id', 'ap_coordinate', 'location_geo_type', 'location_feature'
        )

        return Response({
            'location_counts': list(location_counts),
            'geo_points': list(geo_points)
        })


# Keep the existing views but update them to support the file_upload link
class UploadDataView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        data_type = request.data.get('type', 'all')

        if not file:
            return Response({'error': 'No file provided'},
                            status=status.HTTP_400_BAD_REQUEST)

        try:
            # Create a default session for backward compatibility
            session = UploadSession.objects.create(
                user=request.user,
                name=f"Upload {datetime.now().strftime('%Y-%m-%d %H:%M')}"
            )

            # Create file upload record
            file_upload = FileUpload.objects.create(
                session=session,
                file_name=file.name,
                file_type=data_type
            )

            file.seek(0)
            result = {}

            # Process file based on type
            if data_type in ['core', 'all']:
                uploader = UploadToSessionView()
                result['core'] = uploader._process_core_data(file, file_upload)
                file.seek(0)

            if data_type in ['geo', 'all']:
                uploader = UploadToSessionView()
                result['geo'] = uploader._process_geo_data(file, file_upload)

            return Response(result, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class CoreDataView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Core.objects.all()

        # Apply filters if provided
        ap_id = request.query_params.get('ap_id')
        if ap_id:
            queryset = queryset.filter(ap_id=ap_id)

        device_id = request.query_params.get('device_id')
        if device_id:
            queryset = queryset.filter(device_id=device_id)

        action_type = request.query_params.get('action_type')
        if action_type:
            queryset = queryset.filter(action_type=action_type)

        # Filter by session if provided
        session_id = request.query_params.get('session_id')
        if session_id:
            queryset = queryset.filter(file_upload__session_id=session_id)

        # Limit results
        limit = int(request.query_params.get('limit', 100))
        queryset = queryset[:limit]

        serializer = CoreSerializer(queryset, many=True)
        return Response(serializer.data)


class GeoSpecialDataView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = GeoSpecial.objects.all()

        # Apply filters if provided
        ap_id = request.query_params.get('ap_id')
        if ap_id:
            queryset = queryset.filter(ap_id=ap_id)

        location_type = request.query_params.get('location_geo_type')
        if location_type:
            queryset = queryset.filter(location_geo_type=location_type)

        # Filter by session if provided
        session_id = request.query_params.get('session_id')
        if session_id:
            queryset = queryset.filter(file_upload__session_id=session_id)

        # Limit results
        limit = int(request.query_params.get('limit', 100))
        queryset = queryset[:limit]

        serializer = GeoSpecialSerializer(queryset, many=True)
        return Response(serializer.data)