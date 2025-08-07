# apps/data/urls.py
from django.urls import path
from .views import (
    UploadDataView, CoreDataView, GeoSpecialDataView,
    SessionView, SessionDetailView, UploadToSessionView, SessionVisualizationDataView
)

urlpatterns = [
    # Existing URLs
    path('upload/', UploadDataView.as_view(), name='upload-data'),
    path('core/', CoreDataView.as_view(), name='core-data'),
    path('geo/', GeoSpecialDataView.as_view(), name='geo-data'),

    # New session-based URLs
    path('sessions/', SessionView.as_view(), name='sessions'),
    path('sessions/<uuid:session_id>/', SessionDetailView.as_view(), name='session-detail'),
    path('sessions/<uuid:session_id>/upload/', UploadToSessionView.as_view(), name='session-upload'),
    path('sessions/<uuid:session_id>/visualization/', SessionVisualizationDataView.as_view(),
         name='session-visualization'),
]