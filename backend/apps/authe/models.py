# apps/authe/models.py
from django.db import models
from django.contrib.auth.models import AbstractUser
import uuid

class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True)
    organization_type = models.CharField(
        max_length=100,
        choices=[
            ('government', 'Government'),
            ('academia', 'Academia'),
            ('company', 'Company'),
        ],
        default='academia'
    )
    organization_name = models.CharField(max_length=255, default='UNC Charlotte')
    date_joined = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(null=True)

    class Meta:
        db_table = 'authentication_user'
        ordering = ['-date_joined']

    def __str__(self):
        return f"{self.username} ({self.organization_name})"