# apps/authe/urls.py
from django.urls import path
from .views import AuthViewSet

urlpatterns = [
    path('register/', AuthViewSet.as_view(), name='register'),
    path('login/', AuthViewSet.as_view(), name='login'),
    path('refresh/', AuthViewSet.as_view(), name='refresh'),
    path('me/', AuthViewSet.as_view(), name='me'),
]