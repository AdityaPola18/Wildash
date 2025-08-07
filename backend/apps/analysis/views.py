# apps/analysis/views.py
from rest_framework import viewsets
from rest_framework.response import Response

class AnalysisViewSet(viewsets.ViewSet):
    def list(self, request):
        return Response({'message': 'Analysis list endpoint'})