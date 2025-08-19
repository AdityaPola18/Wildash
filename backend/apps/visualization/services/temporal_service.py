# backend/apps/visualization/services/temporal_service.py
import pandas as pd
import numpy as np


def get_daily_user_count(df, start_date, end_date):
    """Calculates the daily unique user count for a given date range."""
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_filtered = df[(df['date'] >= start_date) & (df['date'] <= end_date)]

    user_daily = df_filtered.groupby('date')['user_index'].nunique().reset_index()
    user_daily = user_daily.rename(columns={'user_index': 'count'})

    # Format for JSON response
    return user_daily.to_dict('records')


def get_temporal_user_count(df, target_date):
    """Calculates the hourly unique user count for a specific day."""
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_day = df[df['date'] == target_date]

    if df_day.empty:
        return []

    df_day['hour'] = pd.to_datetime(df_day['starttime']).dt.hour
    user_hourly = df_day.groupby('hour')['user_index'].nunique().reset_index()
    user_hourly = user_hourly.rename(columns={'user_index': 'count'})

    # Ensure all 24 hours are present
    full_day = pd.DataFrame({'hour': range(24)})
    user_hourly = pd.merge(full_day, user_hourly, on='hour', how='left').fillna(0)

    return user_hourly.to_dict('records')