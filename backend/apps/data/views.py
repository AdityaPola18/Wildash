# apps/data/views.py
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Core, GeoSpecial, UploadSession, FileUpload
from .serializers import CoreSerializer, GeoSpecialSerializer
from .file_processor import FileProcessor
from datetime import datetime
import uuid


class UploadDataView(APIView):
    """Simplified file upload endpoint"""
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        data_type = request.data.get('type', 'all')

        if not file:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Create upload session and file record
            session = UploadSession.objects.create(
                user=request.user,
                name=f"Upload {datetime.now().strftime('%Y-%m-%d %H:%M')}"
            )

            file_upload = FileUpload.objects.create(
                session=session,
                file_name=file.name,
                file_type=data_type
            )

            # Process file
            result = FileProcessor.process_file(file, data_type, file_upload)

            if 'error' in result:
                return Response(result, status=status.HTTP_400_BAD_REQUEST)

            return Response(result, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)


class CoreDataView(APIView):
    """Get core data with simple filtering"""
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
    """Get geographical data with simple filtering"""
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
    """Simple session management"""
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