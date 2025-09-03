# apps/visualization/services/spatial_service.py
import pandas as pd
import numpy as np
from datetime import datetime
from apps.analysis.models import AnalyzedStay
from .filter_utils import apply_filters


def get_top_aps_ranking(session_id, target_date=None, **filters):
    """Get top APs ranking by activity count with filters"""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return []

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Handle date parameter
    if target_date:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        # Ensure timezone-naive datetime for date extraction
        df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)
        df['date'] = df['starttime'].dt.date
        df = df[df['date'] == target_date]

    if df.empty:
        return []

    # Execute business logic
    return _calculate_top_aps(df)


def get_ap_hourly_heatmap(session_id, target_date=None, **filters):
    """Get AP hourly heatmap data with filters"""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return []

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Handle date parameter
    if target_date:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()
        # Ensure timezone-naive datetime for date extraction
        df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)
        df['date'] = df['starttime'].dt.date
        df = df[df['date'] == target_date]

    if df.empty:
        return []

    # Execute business logic
    return _calculate_heatmap_data(df)


def _calculate_top_aps(df):
    """Calculate top APs by activity count"""
    # Get activity count for each AP (count both start and end activities)
    start_counts = df['start_building'].value_counts().to_dict()
    end_counts = df['end_building'].value_counts().to_dict()

    # Combine counts
    all_buildings = set(list(start_counts.keys()) + list(end_counts.keys()))
    ap_counts = []

    for building in all_buildings:
        total_count = start_counts.get(building, 0) + end_counts.get(building, 0)
        ap_counts.append({
            'ap_name': building,
            'activity_count': total_count
        })

    # Sort by activity count and add ranking
    ap_counts.sort(key=lambda x: x['activity_count'], reverse=True)
    for i, ap in enumerate(ap_counts):
        ap['rank'] = i + 1

    return ap_counts


def _calculate_heatmap_data(df):
    """Calculate heatmap data for AP hourly distribution"""
    if df.empty:
        return []

    # Ensure timezone-naive datetime for hour extraction
    df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)
    df['hour'] = df['starttime'].dt.hour

    # Get all unique buildings and hours
    all_buildings = set(df['start_building'].unique()) | set(df['end_building'].unique())
    all_hours = range(24)

    heatmap_data = []

    for building in all_buildings:
        for hour in all_hours:
            # Count activities for this building at this hour
            start_activities = len(df[(df['start_building'] == building) & (df['hour'] == hour)])
            end_activities = len(df[(df['end_building'] == building) & (df['hour'] == hour)])
            total_activities = start_activities + end_activities

            heatmap_data.append({
                'ap_name': building,
                'hour': hour,
                'activity_count': total_activities
            })

    return heatmap_data


def get_building_flows(session_id, target_date=None, **filters):
    """Get building inflow and outflow data with filters"""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return []

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Handle date parameter
    if not target_date:
        # Ensure timezone-naive datetime for date extraction
        df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)
        dates = df['starttime'].dt.date
        target_date = dates.min()
    else:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

    # Execute business logic
    return _calculate_building_flows(df, target_date)


def _calculate_building_flows(df, target_date):
    """Calculate building inflow, outflow, and internal flow"""
    if df.empty:
        return []

    # Ensure timezone-naive datetime for date filtering
    df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)
    df['endtime'] = pd.to_datetime(df['endtime'], utc=True).dt.tz_localize(None)

    # Filter data for the target date
    df['date'] = df['starttime'].dt.date
    df_all = df[df['date'] == target_date]

    if df_all.empty:
        return []

    # Add hour information
    df_all['starthour'] = df_all['starttime'].dt.hour
    df_all['endhour'] = df_all['endtime'].dt.hour

    # Calculate inflow (number of sessions starting per hour per building)
    inflow = df_all[['user_index', 'starthour', 'start_building']].groupby(
        ['starthour', 'start_building']).count().reset_index()
    inflow = inflow.rename(columns={
        'starthour': 'hour',
        'start_building': 'building',
        'user_index': 'inflow'
    })

    # Calculate outflow (number of sessions ending per hour per building)
    outflow = df_all[['user_index', 'endhour', 'start_building']].groupby(
        ['endhour', 'start_building']).count().reset_index()
    outflow = outflow.rename(columns={
        'endhour': 'hour',
        'start_building': 'building',
        'user_index': 'outflow'
    })

    # Merge inflow and outflow data
    flows = pd.merge(inflow, outflow, on=['hour', 'building'], how='outer').fillna(0)

    # Calculate internal flow (simplified version)
    flows['intraflow'] = 0
    hourlist = flows['hour'].unique()
    buildinglist = flows['building'].unique()

    for each_hour in hourlist:
        for each_building in buildinglist:
            # Calculate sessions that span across this hour at this location
            df_temp = df_all[
                (df_all['start_building'] == each_building) &
                (df_all['starthour'] <= each_hour - 1) &
                (df_all['endhour'] > each_hour + 1)
                ]

            # Update internal flow count
            mask = (flows['hour'] == each_hour) & (flows['building'] == each_building)
            if mask.any():
                flows.loc[mask, 'intraflow'] = len(df_temp)

    return flows.to_dict('records')