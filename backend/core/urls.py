# core/urls.py
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/authe/', include('apps.authe.urls')),
    path('api/data/', include('apps.data.urls')),
]