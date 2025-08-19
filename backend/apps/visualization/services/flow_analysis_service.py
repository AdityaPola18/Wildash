# backend/apps/visualization/services/flow_analysis_service.py
import pandas as pd
import numpy as np
from datetime import datetime


def get_od_flow_data(df, target_date):
    """
    Get OD flow between buildings from analyzed stay data
    Based on get_building_flow.py script
    """
    if df.empty:
        return pd.DataFrame()

    # Filter data for target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df1 = df[df['date'] == target_date]

    if df1.empty:
        return pd.DataFrame()

    return get_od(df1)


def get_od(df1):
    """Extract OD flows from stay data"""
    df1_stay = df1.loc[df1['mode'] == 2].copy()

    if df1_stay.empty:
        return pd.DataFrame()

    # Sort by user and time to get proper sequence
    df1_stay = df1_stay.sort_values(['user_index', 'starttime'])

    # Shift to get next building for each user
    df1_stay['Building_shift1'] = df1_stay.groupby('user_index')['start_building'].shift(-1)
    df1_stay['starttime_shift'] = df1_stay.groupby('user_index')['starttime'].shift(-1)
    df1_stay['Endlat1'] = df1_stay.groupby('user_index')['end_lat'].shift(-1)
    df1_stay['Endlng1'] = df1_stay.groupby('user_index')['end_lng'].shift(-1)

    # Remove rows without next building
    df1_stay1 = df1_stay.loc[~df1_stay['Building_shift1'].isnull()]

    if df1_stay1.empty:
        return pd.DataFrame()

    # Create OD dataframe
    df1_od = df1_stay1[['user_index', 'endtime', 'starttime_shift', 'duration', 'end_building',
                        'Building_shift1', 'start_lat', 'start_lng', 'Endlat1', 'Endlng1']].copy()

    # Rename columns to match expected format
    df1_od = df1_od.rename(columns={
        "endtime": "starttime",
        "starttime_shift": "endtime",
        "end_building": "start_building",
        "Building_shift1": "end_building",
        "Endlat1": "end_lat",
        "Endlng1": "end_lng"
    })

    # Calculate duration between movements
    df1_od['duration'] = (pd.to_datetime(df1_od['endtime'], format="mixed") -
                          pd.to_datetime(df1_od['starttime'], format="mixed")) / np.timedelta64(1, 's')

    # Filter valid movements
    df1_od = df1_od[df1_od['duration'] >= 0]
    df1_od = df1_od.loc[df1_od['start_building'] != df1_od['end_building']]

    return df1_od


def get_attribute_table(df1_od):
    """Process OD data into flow table with bidirectional flows"""
    if df1_od.empty:
        return pd.DataFrame()

    # Add hour information
    df1_od['Hour'] = pd.to_datetime(df1_od['starttime'], format="mixed").dt.hour

    # Group by building pairs and hour
    group_flow = df1_od[['user_index', 'start_building', 'end_building', 'Hour']].groupby(
        ['start_building', 'end_building', 'Hour']).count().reset_index()

    if group_flow.empty:
        return pd.DataFrame()

    # Create reverse flows for bidirectional analysis
    group_flow_reversed = group_flow.rename(columns={
        'end_building': 'start_building',
        'start_building': 'end_building',
        'user_index': 'Count'
    })

    # Merge to get bidirectional flows
    group_flow_all = pd.merge(group_flow, group_flow_reversed,
                              on=['start_building', 'end_building', 'Hour'], how='outer')

    group_flow_all = group_flow_all.fillna(0)
    group_flow_all['total'] = group_flow_all['user_index'] + group_flow_all['Count']

    # Remove duplicates using check string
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


def get_inflow_outflow_data(df, target_date):
    """
    Get inflow, outflow and intraflow for each building
    Based on get_inflow_outflow_intraflow.py script
    """
    if df.empty:
        return []

    # Filter data for target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_all = df[df['date'] == target_date]

    if df_all.empty:
        return []

    # Add hour information
    df_all['starthour'] = pd.to_datetime(df_all['starttime']).dt.hour
    df_all['endhour'] = pd.to_datetime(df_all['endtime']).dt.hour

    # Calculate inflow (sessions starting in each hour/building)
    inflow = df_all[['user_index', 'starthour', 'start_building']].groupby(
        ['starthour', 'start_building']).count().reset_index()
    inflow = inflow.rename(columns={
        'starthour': 'hour',
        'start_building': 'building',
        'user_index': 'inflow'
    })

    # Calculate outflow (sessions ending in each hour/building)
    outflow = df_all[['user_index', 'endhour', 'start_building']].groupby(
        ['endhour', 'start_building']).count().reset_index()
    outflow = outflow.rename(columns={
        'endhour': 'hour',
        'start_building': 'building',
        'user_index': 'outflow'
    })

    # Merge inflow and outflow
    flows = pd.merge(inflow, outflow, on=['hour', 'building'], how='outer').fillna(0)

    # Calculate intraflow (simplified version)
    flows['intraflow'] = 0
    hourlist = flows['hour'].unique()
    buildinglist = flows['building'].unique()

    for each_hour in hourlist:
        for each_building in buildinglist:
            # Sessions that start before this hour and end after this hour
            df_temp = df_all[
                (df_all['start_building'] == each_building) &
                (df_all['starthour'] <= each_hour - 1) &
                (df_all['endhour'] > each_hour + 1)
                ]

            # Update intraflow count
            mask = (flows['hour'] == each_hour) & (flows['building'] == each_building)
            if mask.any():
                flows.loc[mask, 'intraflow'] = len(df_temp)

    return flows.to_dict('records')


def get_daily_user_count_data(df, start_date, end_date):
    """
    Get daily user count from analyzed stay data
    Based on web_tool_graph_code.py script
    """
    if df.empty:
        return []

    # Add date and day of week information
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df['dow'] = pd.to_datetime(df['starttime']).dt.dayofweek

    # Filter by date range
    df_filtered = df[(df['date'] >= start_date) & (df['date'] <= end_date)]

    if df_filtered.empty:
        return []

    # Group by date and count unique users
    user_daily = df_filtered[['date', 'user_index', 'dow']].groupby(['date', 'dow']).nunique().reset_index()
    user_daily = user_daily.rename(columns={'user_index': 'count'})

    return user_daily[['date', 'count']].to_dict('records')


def get_temporal_user_count_data(df, target_date):
    """
    Get hourly user count for a specific date
    Based on web_tool_graph_code.py script
    """
    if df.empty:
        return []

    # Filter for target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_day = df[df['date'] == target_date]

    if df_day.empty:
        return []

    # Add hour information
    df_day['hour'] = pd.to_datetime(df_day['starttime']).dt.hour

    # Count unique users per hour
    user_hourly = df_day[['hour', 'user_index']].groupby('hour').nunique().reset_index()
    user_hourly = user_hourly.rename(columns={'user_index': 'count'})

    # Ensure all 24 hours are present
    full_day = pd.DataFrame({'hour': range(24)})
    user_hourly = pd.merge(full_day, user_hourly, on='hour', how='left').fillna(0)

    return user_hourly.to_dict('records')