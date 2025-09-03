# apps/visualization/services/temporal_service.py
import pandas as pd
from datetime import datetime
from apps.analysis.models import AnalyzedStay
from .timezone_utils import convert_utc_to_display_timezone, parse_time_filter_to_utc
from .simple_filters import apply_simple_filters


def get_daily_user_count(session_id, start_date=None, end_date=None, **filters):
    """Get daily user statistics with filters."""
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return []

    data = list(queryset.values())
    df = pd.DataFrame(data)
    
    # Convert UTC data to display timezone
    df = convert_utc_to_display_timezone(df, session_id)
    
    # Apply simple filters (removing timezone-specific filter logic)
    df = apply_simple_filters(df, session_id, **filters)

    if df.empty:
        return []

    if not start_date or not end_date:
        dates = pd.to_datetime(df['starttime']).dt.date
        start_date = start_date or dates.min()
        end_date = end_date or dates.max()
    else:
        # Handle both date strings (YYYY-MM-DD) and datetime strings (ISO format)
        if 'T' in str(start_date):
            start_date = pd.to_datetime(start_date).date()
        else:
            start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
            
        if 'T' in str(end_date):
            end_date = pd.to_datetime(end_date).date()
        else:
            end_date = datetime.strptime(end_date, '%Y-%m-%d').date()

    return _calculate_daily_user_count(df, start_date, end_date)


def get_hourly_user_count(session_id, target_date=None, include_buildings=False, **filters):
    """Get hourly user statistics with optional building breakdown."""
    queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
    if not queryset.exists():
        return {'total': [], 'buildings': {}}

    data = list(queryset.values())
    df = pd.DataFrame(data)
    
    # Convert UTC data to display timezone
    df = convert_utc_to_display_timezone(df, session_id)
    
    # Apply simple filters
    df = apply_simple_filters(df, session_id, **filters)

    if df.empty:
        return {'total': [], 'buildings': {}}

    if not target_date:
        # Data is already in display timezone
        dates = pd.to_datetime(df['starttime']).dt.date
        target_date = dates.min() if not dates.empty else None

    if target_date:
        if isinstance(target_date, str):
            target_date = datetime.strptime(target_date, '%Y-%m-%d').date()

    total_hourly = _calculate_hourly_user_count(df, target_date) if target_date else []

    result = {'total': total_hourly, 'buildings': {}}

    if include_buildings and target_date:
        building_hourly = _calculate_hourly_by_building(df, target_date)
        result['buildings'] = building_hourly

    return result


def _calculate_daily_user_count(df, start_date, end_date):
    """Calculate daily user statistics (data already in display timezone)."""
    # Data is already in display timezone
    df['starttime'] = pd.to_datetime(df['starttime'])
    df['date'] = df['starttime'].dt.date
    df['dow'] = df['starttime'].dt.dayofweek

    df_filtered = df[(df['date'] >= start_date) & (df['date'] <= end_date)]

    if df_filtered.empty:
        return []

    user_daily = df_filtered[['date', 'user_index', 'dow']].groupby(['date', 'dow']).nunique().reset_index()
    user_daily = user_daily.rename(columns={'user_index': 'count'})

    return user_daily[['date', 'count']].to_dict('records')


def _calculate_hourly_user_count(df, target_date):
    """Calculate hourly user statistics (data already in display timezone)."""
    if 'starttime' not in df.columns:
        return []

    # Data is already in display timezone
    df['starttime'] = pd.to_datetime(df['starttime'])
    df['date'] = df['starttime'].dt.date
    df_day = df[df['date'] == target_date]

    if df_day.empty:
        return []

    df_day['hour'] = df_day['starttime'].dt.hour

    user_hourly = df_day[['hour', 'user_index']].groupby('hour').nunique().reset_index()
    user_hourly = user_hourly.rename(columns={'user_index': 'count'})

    full_day = pd.DataFrame({'hour': range(24)})
    user_hourly = pd.merge(full_day, user_hourly, on='hour', how='left').fillna(0)
    user_hourly['count'] = user_hourly['count'].astype(int)

    return user_hourly.to_dict('records')


def _calculate_hourly_by_building(df, target_date):
    """Calculate hourly user count per building (data already in display timezone)."""
    if df.empty:
        return {}

    # Data is already in display timezone
    df['starttime'] = pd.to_datetime(df['starttime'])
    df['date'] = df['starttime'].dt.date
    df_day = df[df['date'] == target_date]

    if df_day.empty:
        return {}

    df_day = df_day.copy()
    df_day['hour'] = df_day['starttime'].dt.hour

    all_buildings = set()
    if 'start_building' in df_day.columns:
        all_buildings.update(df_day['start_building'].dropna().unique())
    if 'end_building' in df_day.columns:
        all_buildings.update(df_day['end_building'].dropna().unique())

    building_data = {}

    for building in all_buildings:
        building_mask = (
                (df_day['start_building'] == building) |
                (df_day['end_building'] == building)
        )
        building_df = df_day[building_mask]

        if not building_df.empty:
            hourly_count = building_df.groupby('hour')['user_index'].nunique().reset_index()
            hourly_count = hourly_count.rename(columns={'user_index': 'count'})

            full_day = pd.DataFrame({'hour': range(24)})
            hourly_count = pd.merge(full_day, hourly_count, on='hour', how='left').fillna(0)
            hourly_count['count'] = hourly_count['count'].astype(int)

            building_data[str(building)] = hourly_count.to_dict('records')

    return building_data