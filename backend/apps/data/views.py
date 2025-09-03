# backend/apps/data/views.py
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from .models import Core, GeoSpecial, UploadSession, FileUpload
from .serializers import CoreSerializer, GeoSpecialSerializer
from .services.file_processing_service import FileProcessor
from datetime import datetime
import uuid
import pandas as pd
from io import StringIO
from apps.analysis.models import AnalyzedStay
import logging

logger = logging.getLogger(__name__)


class UploadDataView(APIView):
    """
    处理文件上传的视图
    根据你的设计：
    1. data app 处理原始文件上传和格式转换
    2. analysis app 将处理后的数据转换为标准化的stay数据格式
    3. visualization app 提供可视化数据
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        file = request.FILES.get('file')
        data_type = request.data.get('type', 'all')

        if not file:
            return Response({'error': 'No file provided'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # 创建上传会话
            session = UploadSession.objects.create(
                user=request.user,
                name=f"{file.name} - {datetime.now().strftime('%Y-%m-%d %H:%M')}",
                timezone=request.data.get('timezone', 'EST')
            )

            # 创建文件上传记录
            file_upload = FileUpload.objects.create(
                session=session,
                file_name=file.name,
                file_type=data_type
            )

            # 检查是否是预处理的分析数据（跳过LLM处理的测试文件）
            if self._is_analyzed_data(file):
                records_processed = self._process_analyzed_data(file, session)
                file_upload.processed_records = records_processed
                file_upload.save()

                return Response({
                    'message': f'Successfully processed {records_processed} analyzed records',
                    'session': {
                        'id': session.id,
                        'name': session.name,
                        'created_at': session.created_at
                    }
                }, status=status.HTTP_201_CREATED)

            else:
                # 处理原始WiFi数据（将来会使用LLM处理）
                result = FileProcessor.process_file(file, data_type, file_upload)

                if 'error' in result:
                    return Response({'error': result['error']}, status=status.HTTP_400_BAD_REQUEST)

                return Response({
                    'message': result['message'],
                    'session': {
                        'id': session.id,
                        'name': session.name,
                        'created_at': session.created_at
                    }
                }, status=status.HTTP_201_CREATED)

        except Exception as e:
            logger.error(f"Upload error: {str(e)}")
            return Response({
                'error': f'Upload failed: {str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _is_analyzed_data(self, file):
        """检查是否是已分析的数据文件 - 通过CSV列名判断"""
        try:
            file.seek(0)
            header = file.readline().decode('utf-8')
            file.seek(0)

            # 检查是否包含已分析数据的特征列
            analyzed_columns = ['User_Index', 'Starttime', 'Duration', 'Startbuilding']
            return any(col in header for col in analyzed_columns)
        except:
            return False

    def _process_analyzed_data(self, file, session):
        """处理已分析的数据文件（跳过LLM处理步骤）"""
        try:
            # 读取CSV内容
            csv_content = file.read().decode('utf-8')
            df = pd.read_csv(StringIO(csv_content))

            # 标准化列名
            column_mapping = {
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
            }

            # 重命名列
            df = df.rename(columns=column_mapping)

            # 确保日期时间格式正确，处理可能的毫秒
            df['starttime'] = pd.to_datetime(df['starttime'], format='mixed')
            df['endtime'] = pd.to_datetime(df['endtime'], format='mixed')

            # 批量创建AnalyzedStay记录
            stay_instances = []
            for _, row in df.iterrows():
                stay_instances.append(AnalyzedStay(
                    upload_session=session,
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
                ))

            # 批量插入数据库
            AnalyzedStay.objects.bulk_create(stay_instances)

            return len(stay_instances)

        except Exception as e:
            logger.error(f"Error processing analyzed data: {str(e)}")
            raise


class CoreDataView(APIView):
    """获取核心数据"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = Core.objects.all()

        # 应用简单过滤器
        for param in ['ap_id', 'device_id', 'action_type']:
            value = request.query_params.get(param)
            if value:
                queryset = queryset.filter(**{param: value})

        # 限制结果数量
        limit = int(request.query_params.get('limit', 100))
        queryset = queryset[:limit]

        serializer = CoreSerializer(queryset, many=True)
        return Response(serializer.data)


class GeoDataView(APIView):
    """获取地理数据"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        queryset = GeoSpecial.objects.all()

        # 应用简单过滤器
        for param in ['ap_id', 'location_geo_type']:
            value = request.query_params.get(param)
            if value:
                queryset = queryset.filter(**{param: value})

        # 限制结果数量
        limit = int(request.query_params.get('limit', 100))
        queryset = queryset[:limit]

        serializer = GeoSpecialSerializer(queryset, many=True)
        return Response(serializer.data)


class SessionView(APIView):
    """会话管理"""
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
            'file_count': session.files.count(),
            'analyzed_records': AnalyzedStay.objects.filter(upload_session=session).count()
        } for session in sessions]

        return Response(data)