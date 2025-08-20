# apps/visualization/services/flow_service.py
import pandas as pd
import numpy as np
from datetime import datetime
from apps.analysis.models import AnalyzedStay
from .filter_utils import apply_filters


def get_od_flow(session_id, target_date=None, **filters):
    """Get OD flow network data with filters"""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return {'nodes': [], 'edges': []}

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Handle date parameter
    if not target_date:
        dates = pd.to_datetime(df['starttime']).dt.date
        target_date = dates.min()
    else:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

    # Get OD flow data
    df_od = _get_od_flow_data(df, target_date)

    if df_od.empty:
        return {'nodes': [], 'edges': []}

    # Build network graph data
    return _build_network_data(df_od)


def get_map_flow(session_id, target_date=None, **filters):
    """Get map flow data with filters"""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return {'buildings': [], 'flows': []}

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Handle date parameter
    if not target_date:
        dates = pd.to_datetime(df['starttime']).dt.date
        target_date = dates.min()
    else:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

    # Filter data for the target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_filtered = df[df['date'] == target_date]

    if df_filtered.empty:
        return {'buildings': [], 'flows': []}

    # Get building data and flow data
    buildings_data = _get_all_buildings_data(df_filtered)
    flows_data = _get_flows_data(df, target_date)

    return {
        'buildings': buildings_data,
        'flows': flows_data
    }


def _get_od_flow_data(df, target_date):
    """Extract OD flow data"""
    if df.empty:
        return pd.DataFrame()

    # Filter data for the target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df1 = df[df['date'] == target_date]

    if df1.empty:
        return pd.DataFrame()

    return _extract_od_movements(df1)


def _extract_od_movements(df1):
    """Extract OD movements from stay data"""
    # Keep only stay records (mode=2)
    df1_stay = df1.loc[df1['mode'] == 2].copy()

    if df1_stay.empty:
        return pd.DataFrame()

    # Sort by user and time
    df1_stay = df1_stay.sort_values(['user_index', 'starttime'])

    # Get the next building for each user
    df1_stay['Building_shift1'] = df1_stay.groupby('user_index')['start_building'].shift(-1)
    df1_stay['starttime_shift'] = df1_stay.groupby('user_index')['starttime'].shift(-1)
    df1_stay['Endlat1'] = df1_stay.groupby('user_index')['end_lat'].shift(-1)
    df1_stay['Endlng1'] = df1_stay.groupby('user_index')['end_lng'].shift(-1)

    # Remove records without a next building
    df1_stay1 = df1_stay.loc[~df1_stay['Building_shift1'].isnull()]

    if df1_stay1.empty:
        return pd.DataFrame()

    # Create OD DataFrame
    df1_od = df1_stay1[['user_index', 'endtime', 'starttime_shift', 'duration', 'end_building',
                        'Building_shift1', 'start_lat', 'start_lng', 'Endlat1', 'Endlng1']].copy()

    # Rename columns
    df1_od = df1_od.rename(columns={
        "endtime": "starttime",
        "starttime_shift": "endtime",
        "end_building": "start_building",
        "Building_shift1": "end_building",
        "Endlat1": "end_lat",
        "Endlng1": "end_lng"
    })

    # Calculate movement duration
    df1_od['duration'] = (pd.to_datetime(df1_od['endtime'], format="mixed") -
                          pd.to_datetime(df1_od['starttime'], format="mixed")) / np.timedelta64(1, 's')

    # Filter valid movements
    df1_od = df1_od[df1_od['duration'] >= 0]
    df1_od = df1_od.loc[df1_od['start_building'] != df1_od['end_building']]

    return df1_od


def _build_network_data(df1_od):
    """Build network graph data"""
    # Get all unique buildings
    buildings = set(df1_od['start_building'].unique()) | set(df1_od['end_building'].unique())
    nodes = [{'id': building, 'label': building} for building in buildings]

    # Get flow statistics
    flow_table = _get_attribute_table(df1_od)
    edges = []

    if not flow_table.empty:
        for _, row in flow_table.iterrows():
            if row['S_to_E_flow'] > 0:
                edges.append({
                    'from': row['Startbuilding'],
                    'to': row['Endbuilding'],
                    'value': int(row['S_to_E_flow'])
                })

    return {'nodes': nodes, 'edges': edges}


def _get_attribute_table(df1_od):
    """Process OD data to generate a flow table"""
    if df1_od.empty:
        return pd.DataFrame()

    # Add hour information
    df1_od['Hour'] = pd.to_datetime(df1_od['starttime'], format="mixed").dt.hour

    # Group by building pairs and hour
    group_flow = df1_od[['user_index', 'start_building', 'end_building', 'Hour']].groupby(
        ['start_building', 'end_building', 'Hour']).count().reset_index()

    if group_flow.empty:
        return pd.DataFrame()

    # Create reverse flow for bidirectional analysis
    group_flow_reversed = group_flow.rename(columns={
        'end_building': 'start_building',
        'start_building': 'end_building',
        'user_index': 'Count'
    })

    # Merge bidirectional flows
    group_flow_all = pd.merge(group_flow, group_flow_reversed,
                              on=['start_building', 'end_building', 'Hour'], how='outer')

    group_flow_all = group_flow_all.fillna(0)
    group_flow_all['total'] = group_flow_all['user_index'] + group_flow_all['Count']

    # Handle duplicates
    group_flow_all['check_string'] = group_flow_all.apply(
        lambda row: ''.join(sorted([row['start_building'], row['end_building']])), axis=1)
    group_flow_all = group_flow_all.drop_duplicates('check_string')
    group_flow_all = group_flow_all.drop(columns=['check_string'])

    # Rename for consistency
    group_flow_all = group_flow_all.rename(columns={
        'user_index': 'S_to_E_flow',
        'Count': 'E_to_S_flow',
        'start_building': 'Startbuilding',
        'end_building': 'Endbuilding'
    })

    return group_flow_all


def _get_all_buildings_data(df):
    """Get coordinates and activity data for all buildings"""
    buildings_data = []

    # Get all unique buildings
    all_buildings = set(df['start_building'].unique()) | set(df['end_building'].unique())

    for building in all_buildings:
        # Get records for this building
        building_rows = df[(df['start_building'] == building) | (df['end_building'] == building)]

        if building_rows.empty:
            continue

        # Try to get coordinates from start_building records
        start_rows = building_rows[building_rows['start_building'] == building]
        if not start_rows.empty:
            lat = start_rows['start_lat'].iloc[0]
            lng = start_rows['start_lng'].iloc[0]
        else:
            # Alternative: get coordinates from end_building records
            end_rows = building_rows[building_rows['end_building'] == building]
            if not end_rows.empty:
                lat = end_rows['end_lat'].iloc[0]
                lng = end_rows['end_lng'].iloc[0]
            else:
                continue

        # Skip invalid coordinates
        if pd.isna(lat) or pd.isna(lng):
            continue

        # Calculate activity count
        activity_count = len(building_rows)

        buildings_data.append({
            'id': building,
            'name': building,
            'lat': float(lat),
            'lng': float(lng),
            'flow': activity_count
        })

    return buildings_data


def _get_flows_data(df, target_date):
    """Get flow data between buildings"""
    # Get OD flow data
    df_od = _get_od_flow_data(df, target_date)
    flows_data = []

    if df_od.empty:
        return flows_data

    # Get flow table
    flow_table = _get_attribute_table(df_od)

    if flow_table.empty:
        return flows_data

    # Create a lookup table for building coordinates
    building_coords = {}

    # Filter data for the target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_filtered = df[df['date'] == target_date]

    # Get coordinates for all buildings
    for _, row in df_filtered.iterrows():
        if row['start_building'] not in building_coords and pd.notna(row['start_lat']) and pd.notna(row['start_lng']):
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