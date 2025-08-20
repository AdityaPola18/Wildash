# apps/visualization/services/spatial_service.py
import pandas as pd
import numpy as np
from datetime import datetime
from apps.analysis.models import AnalyzedStay
from .filter_utils import apply_filters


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
        dates = pd.to_datetime(df['starttime']).dt.date
        target_date = dates.min()
    else:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

    # Execute business logic
    return _calculate_building_flows(df, target_date)


def _calculate_building_flows(df, target_date):
    """Calculate building inflow, outflow, and internal flow"""
    if df.empty:
        return []

    # Filter data for the target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_all = df[df['date'] == target_date]

    if df_all.empty:
        return []

    # Add hour information
    df_all['starthour'] = pd.to_datetime(df_all['starttime']).dt.hour
    df_all['endhour'] = pd.to_datetime(df_all['endtime']).dt.hour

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