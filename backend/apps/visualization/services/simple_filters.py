# backend/apps/visualization/services/simple_filters.py
import pandas as pd
from .timezone_utils import parse_time_filter_to_utc


def apply_simple_filters(df, session_id, start_time=None, end_time=None, day_type=None, selected_aps=None, hourly_mode=False, **kwargs):
    """Apply filters to DataFrame without timezone conversion (data already in display timezone)"""
    if df.empty:
        return df

    filtered_df = df.copy()

    # Apply time range filter
    if start_time or end_time:
        if hourly_mode:
            filtered_df = _apply_date_filter(filtered_df, start_time, end_time)
        else:
            filtered_df = _apply_time_filter(filtered_df, start_time, end_time)

    # Apply day type filter (weekdays/weekends)
    if day_type and day_type != 'all':
        filtered_df = _apply_day_type_filter(filtered_df, day_type)

    # Apply AP selection filter
    if selected_aps:
        filtered_df = _apply_ap_filter(filtered_df, selected_aps)

    return filtered_df


def _apply_time_filter(df, start_time, end_time):
    """Apply time range filter (data already in display timezone)"""
    if 'starttime' not in df.columns:
        return df

    # Data is already in display timezone, so convert to timezone-naive
    df['starttime'] = pd.to_datetime(df['starttime'])

    if start_time:
        start_dt = pd.to_datetime(start_time).tz_localize(None)
        df = df[df['starttime'] >= start_dt]

    if end_time:
        end_dt = pd.to_datetime(end_time).tz_localize(None)
        df = df[df['starttime'] <= end_dt]

    return df


def _apply_day_type_filter(df, day_type):
    """Apply weekday/weekend filter (data already in display timezone)"""
    if 'starttime' not in df.columns:
        return df

    df['starttime'] = pd.to_datetime(df['starttime'])
    df['dayofweek'] = df['starttime'].dt.dayofweek

    if day_type == 'weekdays':
        # Monday=0, Sunday=6, so weekdays are 0-4
        df = df[df['dayofweek'] < 5]
    elif day_type == 'weekends':
        # Saturday=5, Sunday=6
        df = df[df['dayofweek'] >= 5]

    # Clean up temporary column
    df = df.drop(['dayofweek'], axis=1, errors='ignore')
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