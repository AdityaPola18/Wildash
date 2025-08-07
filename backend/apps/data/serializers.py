# apps/data/serializers.py
from rest_framework import serializers
from .models import Core, GeoSpecial

class CoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = Core
        fields = '__all__'

class GeoSpecialSerializer(serializers.ModelSerializer):
    class Meta:
        model = GeoSpecial
        fields = '__all__'

class DataUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
    type = serializers.ChoiceField(choices=['core', 'geo', 'wilson', 'all'])