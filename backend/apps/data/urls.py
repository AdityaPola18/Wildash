# backend/apps/data/urls.py
from django.urls import path
from .views import UploadDataView, CoreDataView, GeoDataView, SessionView

urlpatterns = [
    path('upload/', UploadDataView.as_view(), name='upload-data'),
    path('core/', CoreDataView.as_view(), name='core-data'),
    path('geo/', GeoDataView.as_view(), name='geo-data'),
    path('sessions/', SessionView.as_view(), name='sessions'),
]