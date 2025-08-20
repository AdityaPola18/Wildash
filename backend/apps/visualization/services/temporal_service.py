# apps/visualization/services/temporal_service.py
import pandas as pd
from datetime import datetime
from apps.analysis.models import AnalyzedStay
from .filter_utils import apply_filters


def get_daily_user_count(session_id, start_date=None, end_date=None, **filters):
    """Get daily user statistics with filters."""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return []

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Process date parameters
    if not start_date or not end_date:
        dates = pd.to_datetime(df['starttime']).dt.date
        start_date = start_date or dates.min()
        end_date = end_date or dates.max()
    else:
        start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

    # Execute business logic
    return _calculate_daily_user_count(df, start_date, end_date)


def get_hourly_user_count(session_id, target_date=None, **filters):
    """Get hourly user statistics with filters."""
    # Get data
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return []

    # Convert to DataFrame
    data = list(queryset.values())
    df = pd.DataFrame(data)

    # Apply filters
    df = apply_filters(df, **filters)

    # Process date parameters
    if not target_date:
        dates = pd.to_datetime(df['starttime']).dt.date
        target_date = dates.min()
    else:
        target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

    # Execute business logic
    return _calculate_hourly_user_count(df, target_date)


def _calculate_daily_user_count(df, start_date, end_date):
    """Calculate daily user statistics."""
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


def _calculate_hourly_user_count(df, target_date):
    """Calculate hourly user statistics."""
    # Filter for the target date
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_day = df[df['date'] == target_date]

    if df_day.empty:
        return []

    # Add hour information
    df_day['hour'] = pd.to_datetime(df_day['starttime']).dt.hour

    # Group by hour and count unique users
    user_hourly = df_day[['hour', 'user_index']].groupby('hour').nunique().reset_index()
    user_hourly = user_hourly.rename(columns={'user_index': 'count'})

    # Ensure all 24 hours are present
    full_day = pd.DataFrame({'hour': range(24)})
    user_hourly = pd.merge(full_day, user_hourly, on='hour', how='left').fillna(0)

    return user_hourly.to_dict('records')