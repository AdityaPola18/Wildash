# backend/apps/visualization/services/filter_utils.py
import pandas as pd
from datetime import datetime
import pytz


def apply_filters(df, start_time=None, end_time=None, day_type=None, selected_aps=None, timezone=None):
    """Apply filters to DataFrame with timezone support"""
    if df.empty:
        return df

    filtered_df = df.copy()

    # Apply time range filter with timezone
    if start_time or end_time:
        filtered_df = _apply_time_filter(filtered_df, start_time, end_time, timezone)

    # Apply day type filter (weekdays/weekends)
    if day_type and day_type != 'all':
        filtered_df = _apply_day_type_filter(filtered_df, day_type, timezone)

    # Apply AP selection filter
    if selected_aps:
        filtered_df = _apply_ap_filter(filtered_df, selected_aps)

    return filtered_df


def _get_timezone_offset(timezone_str):
    """Get timezone offset in hours"""
    timezone_offsets = {
        'EST': -5,  # UTC-5
        'EDT': -4,  # UTC-4
        'CST': -6,  # UTC-6
        'CDT': -5,  # UTC-5
        'PST': -8,  # UTC-8
        'PDT': -7,  # UTC-7
        'UTC': 0  # UTC
    }
    return timezone_offsets.get(timezone_str, -5)  # Default to EST


def _apply_time_filter(df, start_time, end_time, timezone=None):
    """Apply time range filter with timezone conversion"""
    if 'starttime' not in df.columns:
        return df

    # Convert starttime to timezone-naive UTC
    df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)

    # Get data timezone offset (assume data is in the specified timezone)
    data_timezone_offset = _get_timezone_offset(timezone or 'EST')

    # Convert data times from data timezone to UTC for comparison
    # Since our data is stored as if it's in the data timezone, we need to adjust it to UTC
    df['starttime_utc'] = df['starttime'] - pd.Timedelta(hours=data_timezone_offset)

    if start_time:
        # Parse start time (this is already in UTC from frontend conversion)
        start_dt = pd.to_datetime(start_time, utc=True).tz_localize(None)
        df = df[df['starttime_utc'] >= start_dt]

    if end_time:
        # Parse end time (this is already in UTC from frontend conversion)
        end_dt = pd.to_datetime(end_time, utc=True).tz_localize(None)
        df = df[df['starttime_utc'] <= end_dt]

    # Drop the temporary UTC column and restore original starttime
    df = df.drop('starttime_utc', axis=1)
    return df


def _apply_day_type_filter(df, day_type, timezone=None):
    """Apply weekday/weekend filter with timezone consideration"""
    if 'starttime' not in df.columns:
        return df

    # Convert to timezone-naive datetime
    df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)

    # Adjust for data timezone to get correct day of week
    data_timezone_offset = _get_timezone_offset(timezone or 'EST')
    df['local_time'] = df['starttime'] - pd.Timedelta(hours=data_timezone_offset)
    df['dayofweek'] = df['local_time'].dt.dayofweek

    if day_type == 'weekdays':
        # Monday=0, Sunday=6, so weekdays are 0-4
        df = df[df['dayofweek'] < 5]
    elif day_type == 'weekends':
        # Saturday=5, Sunday=6
        df = df[df['dayofweek'] >= 5]

    # Clean up temporary columns
    df = df.drop(['local_time', 'dayofweek'], axis=1, errors='ignore')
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
    """Parse filter parameters from request including timezone"""
    # Time filters
    start_time = request.query_params.get('start_time')
    end_time = request.query_params.get('end_time')
    day_type = request.query_params.get('day_type')
    timezone = request.query_params.get('timezone', 'EST')  # Default to EST

    # AP filter
    selected_aps_str = request.query_params.get('selected_aps')
    selected_aps = None
    if selected_aps_str:
        selected_aps = [ap.strip() for ap in selected_aps_str.split(',') if ap.strip()]

    return {
        'start_time': start_time,
        'end_time': end_time,
        'day_type': day_type,
        'selected_aps': selected_aps,
        'timezone': timezone
    }