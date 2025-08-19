# core/urls.py
from django.contrib import admin
from django.urls import path, include
from .views import api_home

urlpatterns = [
    path('', api_home, name='api-home'),
    path('admin/', admin.site.urls),
    path('api/', api_home, name='api-root'),
    path('api/authe/', include('apps.authe.urls')),
    path('api/data/', include('apps.data.urls')),
    path('api/analysis/', include('apps.analysis.urls')),
    path('api/visualization/', include('apps.visualization.urls')),
]