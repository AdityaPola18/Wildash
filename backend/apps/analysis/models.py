# backend/apps/analysis/models.py
from django.db import models

class AnalysisResult(models.Model):
    """
    Model for storing analysis results
    """
    result_type = models.CharField(max_length=50)
    result_data = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'analysis_results'
        app_label = 'analysis'