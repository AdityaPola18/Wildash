# backend/apps/visualization/services/timezone_utils.py
import pandas as pd
import pytz
from apps.data.models import UploadSession


def get_session_timezone(session_id):
    """Get the timezone of an upload session"""
    try:
        session = UploadSession.objects.get(id=session_id)
        return session.timezone
    except UploadSession.DoesNotExist:
        return 'EST'  # Default fallback


def get_timezone_map():
    """Get mapping of timezone codes to pytz timezone names"""
    return {
        'EST': 'US/Eastern',
        'EDT': 'US/Eastern', 
        'CST': 'US/Central',
        'CDT': 'US/Central',
        'PST': 'US/Pacific',
        'PDT': 'US/Pacific',
        'UTC': 'UTC'
    }


def convert_utc_to_display_timezone(df, session_id, time_columns=None):
    """Convert UTC timestamps in DataFrame to display timezone based on session"""
    if df.empty:
        return df
    
    if time_columns is None:
        time_columns = ['starttime', 'endtime']
    
    # Get session timezone
    session_timezone = get_session_timezone(session_id)
    timezone_map = get_timezone_map()
    
    # Convert to display timezone
    display_tz = pytz.timezone(timezone_map.get(session_timezone, 'US/Eastern'))
    
    df = df.copy()
    for col in time_columns:
        if col in df.columns:
            # Convert from UTC to display timezone
            df[col] = pd.to_datetime(df[col], utc=True).dt.tz_convert(display_tz).dt.tz_localize(None)
    
    return df


def parse_time_filter_to_utc(time_str, session_id):
    """Convert time filter string from display timezone to UTC"""
    if not time_str:
        return None
    
    session_timezone = get_session_timezone(session_id)
    timezone_map = get_timezone_map()
    
    # Parse the time string (assumed to be in display timezone)
    dt = pd.to_datetime(time_str)
    
    # Localize to session timezone and convert to UTC
    source_tz = pytz.timezone(timezone_map.get(session_timezone, 'US/Eastern'))
    dt = source_tz.localize(dt).astimezone(pytz.UTC)
    
    return dt.strftime('%Y-%m-%d %H:%M:%S')