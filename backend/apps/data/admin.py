# apps/data/admin.py
from django.contrib import admin
from .models import Core, GeoSpecial

@admin.register(Core)
class CoreAdmin(admin.ModelAdmin):
    list_display = ('id', 'timestamp', 'ap_id', 'device_id', 'action_type')
    list_filter = ('action_type',)
    search_fields = ('ap_id', 'device_id')
    ordering = ('-timestamp',)
    date_hierarchy = 'timestamp'
    list_per_page = 50

@admin.register(GeoSpecial)
class GeoSpecialAdmin(admin.ModelAdmin):
    list_display = ('id', 'ap_id', 'location_geo_type', 'location_feature')
    list_filter = ('location_geo_type',)
    search_fields = ('ap_id', 'location_feature', 'location_id')
    ordering = ('ap_id',)
    list_per_page = 50