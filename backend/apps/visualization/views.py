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
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response([], status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # 如果没有指定日期范围，使用数据中的实际日期范围
        if not start_date or not end_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            start_date = dates.min()
            end_date = dates.max()
        else:
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

        result = get_daily_user_count(df, start_date, end_date)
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

        # 如果没有指定日期，使用数据中的第一天
        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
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
        target_date = request.query_params.get('date')

        if not session_id:
            return Response({'error': 'session_id is required'}, status=status.HTTP_400_BAD_REQUEST)

        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return Response({'nodes': [], 'edges': []}, status=status.HTTP_200_OK)

        data = list(queryset.values())
        df = pd.DataFrame(data)

        # 如果没有指定日期，使用数据中的第一天
        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        result = get_od_flow(df, target_date)
        return Response(result, status=status.HTTP_200_OK)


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

        if not target_date:
            dates = pd.to_datetime(df['starttime']).dt.date
            target_date = dates.min()
        else:
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

        df['date'] = pd.to_datetime(df['starttime']).dt.date
        df = df[df['date'] == target_date]

        if df.empty:
            return Response({'buildings': [], 'flows': []}, status=status.HTTP_200_OK)

        df_od = self._get_od(df)
        if df_od.empty:
            buildings_only = self._get_buildings_data(df)
            return Response({'buildings': buildings_only, 'flows': []}, status=status.HTTP_200_OK)

        flow_table = self._get_attribute_table(df_od)

        buildings_data = self._get_buildings_data(df)

        flows_data = self._get_flows_data(flow_table, df)

        return Response({
            'buildings': buildings_data,
            'flows': flows_data
        }, status=status.HTTP_200_OK)

    def _get_buildings_data(self, df):
        start_buildings = df.groupby('start_building').agg({
            'start_lat': 'first',
            'start_lng': 'first',
            'user_index': 'count'
        }).reset_index()
        start_buildings.columns = ['building', 'lat', 'lng', 'activity_start']

        end_buildings = df.groupby('end_building').agg({
            'end_lat': 'first',
            'end_lng': 'first',
            'user_index': 'count'
        }).reset_index()
        end_buildings.columns = ['building', 'lat', 'lng', 'activity_end']

        buildings = pd.merge(start_buildings, end_buildings, on='building', how='outer', suffixes=('_start', '_end'))

        buildings['lat'] = buildings['lat_start'].fillna(buildings['lat_end'])
        buildings['lng'] = buildings['lng_start'].fillna(buildings['lng_end'])
        buildings['total_activity'] = buildings['activity_start'].fillna(0) + buildings['activity_end'].fillna(0)

        buildings_data = []
        for _, row in buildings.iterrows():
            if pd.notna(row['lat']) and pd.notna(row['lng']):
                buildings_data.append({
                    'id': row['building'],
                    'name': row['building'],
                    'lat': float(row['lat']),
                    'lng': float(row['lng']),
                    'flow': int(row['total_activity'])
                })

        return buildings_data

    def _get_flows_data(self, flow_table, df):
        flows_data = []

        building_coords = {}
        for _, row in df.iterrows():
            if row['start_building'] not in building_coords:
                building_coords[row['start_building']] = (float(row['start_lat']), float(row['start_lng']))
            if row['end_building'] not in building_coords:
                building_coords[row['end_building']] = (float(row['end_lat']), float(row['end_lng']))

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

    def _get_od(self, df1):
        df1_stay = df1.loc[df1['mode'] == 2].copy()
        if df1_stay.empty:
            return pd.DataFrame()

        df1_stay['Building_shift1'] = df1_stay.groupby('user_index')['start_building'].shift(-1)
        df1_stay['starttime_shift'] = df1_stay.groupby('user_index')['starttime'].shift(-1)
        df1_stay['Endlat1'] = df1_stay.groupby('user_index')['end_lat'].shift(-1)
        df1_stay['Endlng1'] = df1_stay.groupby('user_index')['end_lng'].shift(-1)

        df1_stay1 = df1_stay.loc[~df1_stay['Building_shift1'].isnull()]
        if df1_stay1.empty:
            return pd.DataFrame()

        df1_od = df1_stay1[['user_index', 'endtime', 'starttime_shift', 'duration', 'end_building',
                            'Building_shift1', 'start_lat', 'start_lng', 'Endlat1', 'Endlng1']]
        df1_od = df1_od.rename(
            columns={"endtime": "starttime", "starttime_shift": "endtime", "end_building": "start_building",
                     "Building_shift1": "end_building", "Endlat1": "end_lat", "Endlng1": "end_lng"})

        df1_od['duration'] = (pd.to_datetime(df1_od['endtime'], format="mixed") -
                              pd.to_datetime(df1_od['starttime'], format="mixed")) / np.timedelta64(1, 's')

        df1_od = df1_od[df1_od['duration'] >= 0]
        df1_od = df1_od.loc[df1_od['start_building'] != df1_od['end_building']]
        return df1_od

    def _get_attribute_table(self, df1_od):
        if df1_od.empty:
            return pd.DataFrame()

        df1_od['Hour'] = pd.to_datetime(df1_od['starttime'], format="mixed").dt.hour
        group_flow = df1_od[['user_index', 'start_building', 'end_building', 'Hour']].groupby(
            ['start_building', 'end_building', 'Hour']).count().reset_index()

        if group_flow.empty:
            return pd.DataFrame()

        group_flow_reversed = group_flow.rename(
            columns={'end_building': 'start_building', "start_building": "end_building", "user_index": "Count"})
        group_flow_all = pd.merge(group_flow, group_flow_reversed, on=['start_building', 'end_building', 'Hour'],
                                  how='outer')

        group_flow_all = group_flow_all.fillna(0)
        group_flow_all['total'] = group_flow_all['user_index'] + group_flow_all['Count']

        group_flow_all = group_flow_all.drop_duplicates()
        group_flow_all = group_flow_all.rename(columns={'user_index': 'S_to_E_flow', "Count": "E_to_S_flow",
                                                        'start_building': 'Startbuilding',
                                                        'end_building': 'Endbuilding'})
        return group_flow_all