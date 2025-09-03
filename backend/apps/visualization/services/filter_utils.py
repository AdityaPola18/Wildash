# backend/apps/visualization/services/filter_utils.py
import pandas as pd
from datetime import datetime
import pytz


def apply_filters(df, start_time=None, end_time=None, day_type=None, selected_aps=None):
    """Apply filters to DataFrame"""
    if df.empty:
        return df

    filtered_df = df.copy()

    # Apply time range filter
    if start_time or end_time:
        filtered_df = _apply_time_filter(filtered_df, start_time, end_time)

    # Apply day type filter (weekdays/weekends)
    if day_type and day_type != 'all':
        filtered_df = _apply_day_type_filter(filtered_df, day_type)

    # Apply AP selection filter
    if selected_aps:
        filtered_df = _apply_ap_filter(filtered_df, selected_aps)

    return filtered_df


def _apply_time_filter(df, start_time, end_time):
    """Apply time range filter"""
    if 'starttime' not in df.columns:
        return df

    # Convert to datetime if needed
    df['starttime'] = pd.to_datetime(df['starttime'])

    if start_time:
        # Handle ISO format from frontend
        if 'T' in start_time or 'Z' in start_time:
            start_dt = pd.to_datetime(start_time).replace(tzinfo=None)
        else:
            start_dt = pd.to_datetime(start_time)

        # Make timezone-naive for comparison
        if start_dt.tzinfo:
            start_dt = start_dt.replace(tzinfo=None)

        df = df[df['starttime'] >= start_dt]

    if end_time:
        # Handle ISO format from frontend
        if 'T' in end_time or 'Z' in end_time:
            end_dt = pd.to_datetime(end_time).replace(tzinfo=None)
        else:
            end_dt = pd.to_datetime(end_time)

        # Make timezone-naive for comparison
        if end_dt.tzinfo:
            end_dt = end_dt.replace(tzinfo=None)

        df = df[df['starttime'] <= end_dt]

    return df


def _apply_day_type_filter(df, day_type):
    """Apply weekday/weekend filter"""
    if 'starttime' not in df.columns:
        return df

    # Convert to datetime and get day of week
    df['starttime'] = pd.to_datetime(df['starttime'])
    df['dayofweek'] = df['starttime'].dt.dayofweek

    if day_type == 'weekdays':
        # Monday=0, Sunday=6, so weekdays are 0-4
        df = df[df['dayofweek'] < 5]
    elif day_type == 'weekends':
        # Saturday=5, Sunday=6
        df = df[df['dayofweek'] >= 5]

    # Clean up temporary column
    if 'dayofweek' in df.columns:
        df = df.drop('dayofweek', axis=1)

    return df


def _apply_ap_filter(df, selected_aps):
    """Apply AP selection filter"""
    if not selected_aps or not isinstance(selected_aps, list):
        return df

    # Filter based on start_building and end_building
    mask = pd.Series(False, index=df.index)

    if 'start_building' in df.columns:
        mask |= df['start_building'].isin(selected_aps)

    if 'end_building' in df.columns:
        mask |= df['end_building'].isin(selected_aps)

    return df[mask]


def parse_filter_params(request):
    """Parse filter parameters from request"""
    # Time filters
    start_time = request.query_params.get('start_time')
    end_time = request.query_params.get('end_time')
    day_type = request.query_params.get('day_type')

    # AP filter
    selected_aps_str = request.query_params.get('selected_aps')
    selected_aps = None
    if selected_aps_str:
        selected_aps = [ap.strip() for ap in selected_aps_str.split(',') if ap.strip()]

    return {
        'start_time': start_time,
        'end_time': end_time,
        'day_type': day_type,
        'selected_aps': selected_aps
    }