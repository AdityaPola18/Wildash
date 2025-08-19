# backend/apps/visualization/services/network_service.py
import pandas as pd
import numpy as np


def get_od_flow(df, target_date):
    """Calculates the OD flow between buildings for a specific day."""
    df['date'] = pd.to_datetime(df['starttime']).dt.date
    df1 = df[df['date'] == target_date]

    if df1.empty:
        return {'nodes': [], 'edges': []}

    df1_stay = df1[df1['mode'] == 2].copy()
    df1_stay.sort_values(by=['user_index', 'starttime'], inplace=True)

    # Shift to get the next building for each user
    df1_stay['next_building'] = df1_stay.groupby('user_index')['start_building'].shift(-1)
    df1_stay.dropna(subset=['next_building'], inplace=True)

    # Filter out movements within the same building
    df1_od = df1_stay[df1_stay['start_building'] != df1_stay['next_building']]

    if df1_od.empty:
        return {'nodes': [], 'edges': []}

    # Calculate flows
    od_counts = df1_od.groupby(['start_building', 'next_building']).size().reset_index(name='count')

    # Prepare data for network graph
    nodes = pd.unique(df1_od[['start_building', 'next_building']].values.ravel('K'))
    node_list = [{'id': node, 'label': node} for node in nodes]

    edge_list = [
        {'from': row['start_building'], 'to': row['next_building'], 'value': row['count']}
        for index, row in od_counts.iterrows()
    ]

    return {'nodes': node_list, 'edges': edge_list}