# backend/apps/visualization/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from apps.analysis.models import AnalyzedStay
from .services.flow_analysis_service import (
    get_od_flow_data, get_attribute_table, get_inflow_outflow_data,
    get_daily_user_count_data, get_temporal_user_count_data
)
import pandas as pd
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


class DailyUserCountAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # Set default date range if not provided
        if not start_date or not end_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            start_date = dates.min()
            end_date = dates.max()
        else:
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

        result = get_daily_user_count_data(df, start_date, end_date)
        return Response(result, status=status.HTTP_200_OK)


class HourlyUserCountAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # Set default date if not provided
        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        result = get_temporal_user_count_data(df, target_date)
        return Response(result, status=status.HTTP_200_OK)


class BuildingFlowsAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # Set default date if not provided
        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        result = get_inflow_outflow_data(df, target_date)
        return Response(result, status=status.HTTP_200_OK)


class ODFlowAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response({'nodes': [], 'edges': []}, status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # Set default date if not provided
        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        # Get OD flow data
        df_od = get_od_flow_data(df, target_date)

        if df_od.empty:
            return Response({'nodes': [], 'edges': []}, status=status.HTTP_200_OK)

        # Get all unique buildings from OD data
        buildings = set(df_od['start_building'].unique()) | set(df_od['end_building'].unique())
        nodes = [{'id': building, 'label': building} for building in buildings]

        # Get flow counts between buildings
        flow_table = get_attribute_table(df_od)
        edges = []

        if not flow_table.empty:
            for _, row in flow_table.iterrows():
                if row['S_to_E_flow'] > 0:
                    edges.append({
                        'from': row['Startbuilding'],
                        'to': row['Endbuilding'],
                        'value': int(row['S_to_E_flow'])
                    })

        return Response({'nodes': nodes, 'edges': edges}, status=status.HTTP_200_OK)


class MapFlowAPI(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        session_id = request.query_params.get('session_id')
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response({'buildings': [], 'flows': []}, status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # Set default date if not provided
        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        # Filter data for target date
        df['date'] = pd.to_datetime(df['starttime']).dt.date
        df_filtered = df[df['date'] == target_date]

        if df_filtered.empty:
            return Response({'buildings': [], 'flows': []}, status=status.HTTP_200_OK)

        # Get building data with coordinates and activity counts
        buildings_data = self._get_all_buildings_data(df_filtered)

        # Get flow data between buildings
        df_od = get_od_flow_data(df, target_date)
        flows_data = []

        if not df_od.empty:
            flow_table = get_attribute_table(df_od)
            flows_data = self._get_flows_data(flow_table, df_filtered)

        return Response({
            'buildings': buildings_data,
            'flows': flows_data
        }, status=status.HTTP_200_OK)

    def _get_all_buildings_data(self, df):
        """Get all buildings with their coordinates and activity counts"""
        buildings_data = []

        # Get all unique buildings from both start and end buildings
        all_buildings = set(df['start_building'].unique()) | set(df['end_building'].unique())

        for building in all_buildings:
            # Get coordinates from any record for this building
            building_rows = df[(df['start_building'] == building) | (df['end_building'] == building)]

            if building_rows.empty:
                continue

            # Try to get coordinates from start_building records first
            start_rows = building_rows[building_rows['start_building'] == building]
            if not start_rows.empty:
                lat = start_rows['start_lat'].iloc[0]
                lng = start_rows['start_lng'].iloc[0]
            else:
                # Fallback to end_building records
                end_rows = building_rows[building_rows['end_building'] == building]
                if not end_rows.empty:
                    lat = end_rows['end_lat'].iloc[0]
                    lng = end_rows['end_lng'].iloc[0]
                else:
                    continue

            # Skip if coordinates are invalid
            if pd.isna(lat) or pd.isna(lng):
                continue

            # Count activities for this building
            activity_count = len(building_rows)

            buildings_data.append({
                'id': building,
                'name': building,
                'lat': float(lat),
                'lng': float(lng),
                'flow': activity_count
            })

        return buildings_data

    def _get_flows_data(self, flow_table, df):
        """Get flow data between buildings with coordinates"""
        flows_data = []

        if flow_table.empty:
            return flows_data

        # Create building coordinate lookup
        building_coords = {}

        # Get coordinates for all buildings
        for _, row in df.iterrows():
            if row['start_building'] not in building_coords and pd.notna(row['start_lat']) and pd.notna(
                    row['start_lng']):
                building_coords[row['start_building']] = (float(row['start_lat']), float(row['start_lng']))
            if row['end_building'] not in building_coords and pd.notna(row['end_lat']) and pd.notna(row['end_lng']):
                building_coords[row['end_building']] = (float(row['end_lat']), float(row['end_lng']))

        # Create flow lines
        for _, row in flow_table.iterrows():
            from_building = row['Startbuilding']
            to_building = row['Endbuilding']

            if from_building in building_coords and to_building in building_coords:
                from_coords = building_coords[from_building]
                to_coords = building_coords[to_building]

                flows_data.append({
                    'from': from_building,
                    'to': to_building,
                    'value': int(row['S_to_E_flow']),
                    'fromCoords': [from_coords[0], from_coords[1]],
                    'toCoords': [to_coords[0], to_coords[1]]
                })

        return flows_data