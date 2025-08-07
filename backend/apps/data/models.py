# apps/data/models.py
from django.db import models
import uuid


class UploadSession(models.Model):
    """
    Model for tracking user upload sessions
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey('authe.User', on_delete=models.CASCADE, related_name='upload_sessions')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'upload_sessions'
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.name} - {self.user.username}"


class FileUpload(models.Model):
    """
    Model for tracking individual file uploads within a session
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(UploadSession, on_delete=models.CASCADE, related_name='files')
    file_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=50)
    processed_records = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'file_uploads'

    def __str__(self):
        return f"{self.file_name} ({self.file_type})"


class Core(models.Model):
    """
    Model for storing core device activity data
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    timestamp = models.DateTimeField()
    ap_id = models.CharField(max_length=255)
    device_id = models.CharField(max_length=255)
    action_type = models.CharField(max_length=50)
    file_upload = models.ForeignKey(FileUpload, on_delete=models.CASCADE,
                                    related_name='core_records', null=True, blank=True)

    class Meta:
        db_table = 'core_data'
        indexes = [
            models.Index(fields=['timestamp']),
            models.Index(fields=['ap_id']),
            models.Index(fields=['device_id']),
            models.Index(fields=['action_type']),
        ]

    def __str__(self):
        return f"{self.device_id} at {self.ap_id} ({self.action_type})"


class GeoSpecial(models.Model):
    """
    Model for storing geographical information about access points
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ap_id = models.CharField(max_length=255, unique=True)
    ap_coordinate = models.CharField(max_length=50)  # Store as "lat,lng"
    location_geo_information = models.TextField()  # WKT representation
    location_geo_type = models.CharField(max_length=255)
    location_feature = models.CharField(max_length=255)
    location_id = models.CharField(max_length=255)
    file_upload = models.ForeignKey(FileUpload, on_delete=models.CASCADE,
                                    related_name='geo_records', null=True, blank=True)

    class Meta:
        db_table = 'geo_special_data'
        indexes = [
            models.Index(fields=['ap_id']),
            models.Index(fields=['location_geo_type']),
            models.Index(fields=['location_id']),
        ]

    def __str__(self):
        return f"{self.ap_id} - {self.location_feature}"