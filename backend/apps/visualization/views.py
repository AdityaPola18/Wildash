# backend/apps/visualization/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from .services.temporal_service import get_daily_user_count, get_hourly_user_count
from .services.overview_service import get_session_overview
from .services.flow_service import get_od_flow, get_map_flow
from .services.available_aps_service import get_available_aps
from .services.filter_utils import parse_filter_params
from .services.spatial_service import get_building_flows, get_top_aps_ranking, get_ap_hourly_heatmap

import logging

logger = logging.getLogger(__name__)


class DailyUserCountAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_daily_user_count(session_id, start_date, end_date, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in DailyUserCountAPI: {str(e)}")
            return Response({'error': 'Failed to fetch daily user count'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class HourlyUserCountAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')
        include_buildings_param = request.query_params.get('include_buildings', 'false')
        include_buildings = include_buildings_param.lower() in ['true', '1', 'yes']

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            filters = parse_filter_params(request)
            result = get_hourly_user_count(session_id, target_date, include_buildings, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': 'Failed to fetch hourly user count'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class BuildingFlowsAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_building_flows(session_id, target_date, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in BuildingFlowsAPI: {str(e)}")
            return Response({'error': 'Failed to fetch building flows'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class ODFlowAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_od_flow(session_id, target_date, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in ODFlowAPI: {str(e)}")
            return Response({'error': 'Failed to fetch OD flow data'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class MapFlowAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_map_flow(session_id, target_date, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in MapFlowAPI: {str(e)}")
            return Response({'error': 'Failed to fetch map flow data'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class SessionOverviewAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_session_overview(session_id, **filters)
        except Exception as e:
            logger.error(f"Error in SessionOverviewAPI: {str(e)}")
            result = {'error': str(e)}

        if 'error' in result:
            return Response({'error': result['error']}, status=status.HTTP_404_NOT_FOUND)

        return Response(result, status=status.HTTP_200_OK)


class AvailableAPsAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            aps = get_available_aps(session_id)
            return Response({'aps': aps}, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in AvailableAPsAPI: {str(e)}")
            return Response({'error': 'Failed to fetch available APs'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class TopAPsAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_top_aps_ranking(session_id, target_date, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in TopAPsAPI: {str(e)}")
            return Response({'error': 'Failed to fetch top APs data'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


class HourlyHeatmapAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'},
                          status=status.HTTP_400_BAD_REQUEST)

        try:
            # Parse filter parameters
            filters = parse_filter_params(request)
            result = get_ap_hourly_heatmap(session_id, target_date, **filters)
            return Response(result, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"Error in HourlyHeatmapAPI: {str(e)}")
            return Response({'error': 'Failed to fetch heatmap data'},
                          status=status.HTTP_500_INTERNAL_SERVER_ERROR)


