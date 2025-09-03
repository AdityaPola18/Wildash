# apps/visualization/services/overview_service.py
import pandas as pd
from django.db.models import Count, Min, Max
from apps.analysis.models import AnalyzedStay
from apps.data.models import UploadSession, FileUpload
from .filter_utils import apply_filters


def get_session_overview(session_id, **filters):
    """Retrieves overview statistics for a session with filters"""
    import logging
    logger = logging.getLogger(__name__)

    logger.info(f"get_session_overview called with session_id={session_id}, filters={filters}")

    try:
        # Get the session
        session = UploadSession.objects.get(id=session_id)
        logger.info(f"Found session: {session.name}")

        # Get the analysis data
        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)

        if not queryset.exists():
            return {
                'totalRecords': 0,
                'uniqueUsers': 0,
                'uniqueBuildings': 0,
                'timeRange': None,
                'geoInfo': None,
                'fileInfo': _get_file_info(session)
            }

        # Convert to DataFrame and apply filters
        data = list(queryset.values())
        df = pd.DataFrame(data)

        # Apply filters
        df = apply_filters(df, **filters)

        if df.empty:
            return {
                'totalRecords': 0,
                'uniqueUsers': 0,
                'uniqueBuildings': 0,
                'timeRange': None,
                'geoInfo': None,
                'fileInfo': _get_file_info(session)
            }

        # Calculate basic statistics
        stats = _get_basic_stats(df)

        # Calculate time range
        time_range = _get_time_range(df)

        # Calculate geographical information
        geo_info = _get_geo_summary(df)

        # File information
        file_info = _get_file_info(session)

        return {
            'totalRecords': stats['total_records'],
            'uniqueUsers': stats['unique_users'],
            'uniqueBuildings': stats['unique_buildings'],
            'timeRange': time_range,
            'geoInfo': geo_info,
            'fileInfo': file_info
        }

    except UploadSession.DoesNotExist:
        return {'error': 'Session not found'}
    except Exception as e:
        return {'error': str(e)}


def _get_basic_stats(df):
    """Calculates basic statistics"""
    return {
        'total_records': len(df),
        'unique_users': df['user_index'].nunique(),
        'unique_buildings': len(set(df['start_building'].unique()) | set(df['end_building'].unique()))
    }


def _get_time_range(df):
    """Calculates the time range with proper timezone handling"""
    # Ensure timezone-naive datetime
    df['starttime'] = pd.to_datetime(df['starttime'], utc=True).dt.tz_localize(None)
    df['endtime'] = pd.to_datetime(df['endtime'], utc=True).dt.tz_localize(None)

    start_date = df['starttime'].min()
    end_date = df['endtime'].max()
    total_days = (end_date.date() - start_date.date()).days + 1

    return {
        'startDate': start_date.strftime('%Y-%m-%d'),
        'endDate': end_date.strftime('%Y-%m-%d'),
        'totalDays': total_days,
        'startTime': start_date.strftime('%Y-%m-%d %H:%M:%S'),
        'endTime': end_date.strftime('%Y-%m-%d %H:%M:%S')
    }


def _get_geo_summary(df):
    """Retrieves a summary of geographical locations"""
    # Calculate the center position
    valid_coords = df.dropna(subset=['start_lat', 'start_lng'])

    if valid_coords.empty:
        return None

    center_lat = valid_coords['start_lat'].mean()
    center_lng = valid_coords['start_lng'].mean()

    # Calculate the boundaries
    lat_range = {
        'min': valid_coords['start_lat'].min(),
        'max': valid_coords['start_lat'].max()
    }
    lng_range = {
        'min': valid_coords['start_lng'].min(),
        'max': valid_coords['start_lng'].max()
    }

    return {
        'centerLat': round(center_lat, 6),
        'centerLng': round(center_lng, 6),
        'latRange': lat_range,
        'lngRange': lng_range,
        'totalLocations': len(valid_coords)
    }


def _get_file_info(session):
    """Retrieves file information"""
    files = FileUpload.objects.filter(session=session)

    total_records = sum(f.processed_records for f in files)
    file_names = [f.file_name for f in files]

    # Calculate file size (approx. 200 bytes per record)
    estimated_size_bytes = total_records * 200
    file_size = _format_file_size(estimated_size_bytes)

    return {
        'sessionName': session.name,
        'fileCount': files.count(),
        'fileNames': file_names,
        'processedRecords': total_records,
        'estimatedFileSize': file_size,
        'fileSizeBytes': estimated_size_bytes,
        'createdAt': session.created_at.strftime('%Y-%m-%d %H:%M:%S'),
        'updatedAt': session.updated_at.strftime('%Y-%m-%d %H:%M:%S')
    }


def _format_file_size(bytes_size):
    """Formats the file size"""
    if bytes_size < 1024:
        return f"{bytes_size} B"
    elif bytes_size < 1024 * 1024:
        return f"{(bytes_size / 1024):.1f} KB"
    else:
        return f"{(bytes_size / (1024 * 1024)):.1f} MB"