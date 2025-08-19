# backend/apps/data/views.py
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Core, GeoSpecial, UploadSession, FileUpload
from .serializers import CoreSerializer, GeoSpecialSerializer
# Updated import to reflect the new service layer structure
from .services.file_processing_service import FileProcessor
from datetime import datetime
import uuid
# --- New Imports for debug logic ---
import pandas as pd
from io import StringIO
from apps.analysis.models import AnalyzedStay


class UploadDataView(APIView):
    """
    Handles file uploads, creates a session, and for debugging purposes,
    processes 'data_example.csv' directly into the AnalyzedStay model.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        data_type = request.data.get('type', 'all')

        if not file:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Create an UploadSession for this upload event.
            # The session's ID will be used to link all related data.
            session = UploadSession.objects.create(
                user=request.user,
                name=file.name  # Use the original filename for the session name
            )

            # Create a record of the uploaded file.
            file_upload = FileUpload.objects.create(
                session=session,
                file_name=file.name,
                file_type=data_type
            )

            # --- Temporary logic for debugging with data_example.csv ---
            # This block simulates the 'analysis' app's job of processing raw data.
            # In the final product, this logic will be removed from here and
            # handled by your asynchronous LLM processing framework.
            if file.name == 'data_example.csv':
                # Read the CSV content directly from the uploaded file in memory.
                csv_content = file.read().decode('utf-8')
                df = pd.read_csv(StringIO(csv_content))

                # Sanitize and rename columns to match the AnalyzedStay model fields.
                df.rename(columns={
                    'User_Index': 'user_index',
                    'Starttime': 'starttime',
                    'Endtime': 'endtime',
                    'Duration': 'duration',
                    'Startbuilding': 'start_building',
                    'Endbuilding': 'end_building',
                    'Startlat': 'start_lat',
                    'Startlng': 'start_lng',
                    'Endlat': 'end_lat',
                    'Endlng': 'end_lng',
                    'Distance': 'distance',
                    'Mode': 'mode'
                }, inplace=True, errors='ignore')  # 'ignore' prevents errors if a column is missing

                # Prepare a list of AnalyzedStay model instances from the DataFrame.
                stay_instances = [
                    AnalyzedStay(
                        upload_session=session,  # Link each record to the current session
                        user_index=row['user_index'],
                        starttime=row['starttime'],
                        endtime=row['endtime'],
                        duration=row['duration'],
                        start_building=row['start_building'],
                        end_building=row['end_building'],
                        start_lat=row['start_lat'],
                        start_lng=row['start_lng'],
                        end_lat=row['end_lat'],
                        end_lng=row['end_lng'],
                        distance=row['distance'],
                        mode=row['mode']
                    ) for index, row in df.iterrows()
                ]
                # Use bulk_create for efficient insertion of many records into the database.
                AnalyzedStay.objects.bulk_create(stay_instances)

            # --- Modified Success Response ---
            # Return the complete session object. The frontend needs the 'id' to proceed.
            return Response({
                'message': 'File uploaded successfully and is being processed.',
                'session': {
                    'id': session.id,
                    'name': session.name,
                    'created_at': session.created_at
                }
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            # Provide a more informative error message for easier debugging.
            return Response({'error': f'An unexpected error occurred: {str(e)}'},
                            status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class CoreDataView(APIView):
    """Get core data with simple filtering (no changes)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Core.objects.all()

        # Apply simple filters
        for param in ['ap_id', 'device_id', 'action_type']:
            value = request.query_params.get(param)
            if value:
                queryset = queryset.filter(**{param: value})

        # Limit results
        limit = int(request.query_params.get('limit', 100))
        queryset = queryset[:limit]

        serializer = CoreSerializer(queryset, many=True)
        return Response(serializer.data)


class GeoDataView(APIView):
    """Get geographical data with simple filtering (no changes)."""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = GeoSpecial.objects.all()

        # Apply simple filters
        for param in ['ap_id', 'location_geo_type']:
            value = request.query_params.get(param)
            if value:
                queryset = queryset.filter(**{param: value})

        # Limit results
        limit = int(request.query_params.get('limit', 100))
        queryset = queryset[:limit]

        serializer = GeoSpecialSerializer(queryset, many=True)
        return Response(serializer.data)


class SessionView(APIView):
    """Simple session management (no changes)."""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        name = request.data.get('name', f"Session {datetime.now().strftime('%Y-%m-%d %H:%M')}")

        session = UploadSession.objects.create(
            user=request.user,
            name=name,
            description=request.data.get('description', '')
        )

        return Response({
            'id': session.id,
            'name': session.name,
            'created_at': session.created_at
        }, status=status.HTTP_201_CREATED)

    def get(self, request):
        sessions = UploadSession.objects.filter(user=request.user)

        data = [{
            'id': session.id,
            'name': session.name,
            'created_at': session.created_at,
            'file_count': session.files.count()
        } for session in sessions]

        return Response(data)