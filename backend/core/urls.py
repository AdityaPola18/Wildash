# core/urls.py
from django.contrib import admin
from django.urls import path, include
from .views import api_home

urlpatterns = [
    path('', api_home, name='api-home'),  # 添加主页
    path('admin/', admin.site.urls),
    path('api/', api_home, name='api-root'),  # API 根路径也指向主页
    path('api/authe/', include('apps.authe.urls')),
    path('api/data/', include('apps.data.urls')),
]