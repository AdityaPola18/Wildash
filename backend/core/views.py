# core/views.py
from rest_framework.decorators import api_view
from rest_framework.response import Response
from django.conf import settings
from apps.data.models import Core, GeoSpecial
from apps.authe.models import User


@api_view(['GET'])
def api_home(request):
    """Simple API home page with status and basic info"""

    # Get basic statistics
    try:
        stats = {
            'total_users': User.objects.count(),
            'total_core_records': Core.objects.count(),
            'total_geo_records': GeoSpecial.objects.count(),
        }
    except Exception:
        stats = {
            'total_users': 0,
            'total_core_records': 0,
            'total_geo_records': 0,
        }

    return Response({
        'message': 'Welcome to WiLDash API',
        'version': '1.0.0',
        'status': 'active',
        'debug_mode': settings.DEBUG,
        'statistics': stats,
        'endpoints': {
            'authentication': '/api/authe/',
            'data_upload': '/api/data/upload/',
            'core_data': '/api/data/core/',
            'geo_data': '/api/data/geo/',
            'admin': '/admin/',
        },
        'documentation': {
            'api_docs': '/api/docs/' if settings.DEBUG else None,
            'admin_panel': '/admin/',
        }
    })