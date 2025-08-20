# backend/apps/visualization/urls.py
from django.urls import path
from .views import (
    DailyUserCountAPI, HourlyUserCountAPI, BuildingFlowsAPI,
    ODFlowAPI, MapFlowAPI, SessionOverviewAPI, AvailableAPsAPI, TopAPsAPI, HourlyHeatmapAPI
)

urlpatterns = [
    # API for Temporal Tab
    path('temporal/daily_count/', DailyUserCountAPI.as_view(), name='daily-user-count'),
    path('temporal/hourly_count/', HourlyUserCountAPI.as_view(), name='hourly-user-count'),

    # API for Spatial Tab
    path('spatial/building_flows/', BuildingFlowsAPI.as_view(), name='building-flows'),
    path('spatial/top_aps/', TopAPsAPI.as_view(), name='top-aps'),
    path('spatial/hourly_heatmap/', HourlyHeatmapAPI.as_view(), name='hourly-heatmap'),

    # API for Network Tab
    path('network/od_flow/', ODFlowAPI.as_view(), name='od-flow'),
    path('map/flow/', MapFlowAPI.as_view(), name='map-flow'),

    # API for Overview Tab
    path('overview/', SessionOverviewAPI.as_view(), name='session-overview'),

    # API for Available APs
    path('available_aps/', AvailableAPsAPI.as_view(), name='available-aps'),
]