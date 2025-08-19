# backend/apps/analysis/urls.py
from django.urls import path
from .views import AnalysisViewSet

# The 'as_view' method requires a dictionary mapping HTTP methods to view methods.
# For a simple ViewSet list action, we map 'get' to 'list'.
urlpatterns = [
    path('', AnalysisViewSet.as_view({'get': 'list'}), name='analysis-list'),
]