# backend/apps/visualization/services/spatial_service.py
import pandas as pd
import numpy as np


def get_building_flows(df, target_date):
    """Calculates inflow, outflow, and intraflow for each building on a specific day."""
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df_day = df[df['date'] == target_date]

    if df_day.empty:
        return []

    df_day['starthour'] = pd.to_datetime(df_day['starttime']).dt.hour
    df_day['endhour'] = pd.to_datetime(df_day['endtime']).dt.hour

    inflow = df_day.groupby(['starthour', 'start_building'])['user_index'].count().reset_index()
    inflow = inflow.rename(columns={'starthour': 'hour', 'start_building': 'building', 'user_index': 'inflow'})

    outflow = df_day.groupby(['endhour', 'start_building'])['user_index'].count().reset_index()
    outflow = outflow.rename(columns={'endhour': 'hour', 'start_building': 'building', 'user_index': 'outflow'})

    flows = pd.merge(inflow, outflow, on=['hour', 'building'], how='outer').fillna(0)

    # Simplified intraflow logic for API performance
    flows['intraflow'] = 0  # Placeholder for complex intraflow calculation if needed later

    return flows.to_dict('records')