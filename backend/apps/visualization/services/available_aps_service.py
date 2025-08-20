# backend/apps/visualization/services/available_aps_service.py
import pandas as pd
from apps.analysis.models import AnalyzedStay


def get_available_aps(session_id):
    """Get all available APs for a session"""
    try:
        # Get data
        queryset = AnalyzedStay.objects.filter(upload_session_id=session_id)
        if not queryset.exists():
            return []

        # Convert to DataFrame
        data = list(queryset.values('start_building', 'end_building'))
        df = pd.DataFrame(data)

        # Get unique buildings from both start and end
        all_buildings = set()
        if 'start_building' in df.columns:
            all_buildings.update(df['start_building'].unique())
        if 'end_building' in df.columns:
            all_buildings.update(df['end_building'].unique())

        # Remove null values and sort
        aps = sorted([ap for ap in all_buildings if pd.notna(ap) and ap != ''])

        return aps

    except Exception as e:
        return []