# backend/apps/visualization/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from apps.analysis.models import AnalyzedStay
from .services.temporal_service import get_daily_user_count, get_temporal_user_count
from .services.spatial_service import get_building_flows
from .services.network_service import get_od_flow
import pandas as pd
from datetime import datetime


class DailyUserCountAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        start_date = request.query_params.get('start_date', '2021-09-01')
        end_date = request.query_params.get('end_date', '2021-09-30')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        # 转换为DataFrame
        data = list(queryset.values())
        df = pd.DataFrame(data)

        # 解析日期
        start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

        result = get_daily_user_count(df, start_date, end_date)
        return Response(result, status=status.HTTP_200_OK)


class HourlyUserCountAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date', '2021-09-01')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        result = get_temporal_user_count(df, target_date)
        return Response(result, status=status.HTTP_200_OK)


class BuildingFlowsAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date', '2021-09-01')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        result = get_building_flows(df, target_date)
        return Response(result, status=status.HTTP_200_OK)


class ODFlowAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date', '2021-09-01')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response({'nodes': [], 'edges': []}, status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        result = get_od_flow(df, target_date)
        return Response(result, status=status.HTTP_200_OK)