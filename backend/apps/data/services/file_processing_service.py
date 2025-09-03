# apps/data/file_processor.py
"""
Simplified file processing module for handling various file formats
"""
import pandas as pd
import uuid
import logging
import pytz
from django.db import transaction
from apps.data.models import Core, GeoSpecial

logger = logging.getLogger(__name__)

class FileProcessor:
    """Simplified file processor for WiFi data"""
    
    @staticmethod
    def process_file(file, data_type, file_upload=None):
        """Main entry point for file processing"""
        try:
            if data_type == 'core':
                return FileProcessor._process_core_data(file, file_upload)
            elif data_type == 'geo':
                return FileProcessor._process_geo_data(file, file_upload)
            elif data_type == 'all':
                return FileProcessor._process_auto_detect(file, file_upload)
            else:
                return {'error': f"Unsupported data type: {data_type}"}
        except Exception as e:
            logger.error(f"File processing error: {str(e)}")
            return {'error': str(e)}
    
    @staticmethod
    def _process_core_data(file, file_upload=None):
        """Process core WiFi data from CSV"""
        records_created = 0
        
        with transaction.atomic():
            df = pd.read_csv(file)
            df.columns = df.columns.str.lower().str.strip()
            
            # Convert timestamp column with timezone handling
            if 'timestamp' in df.columns:
                df['timestamp'] = pd.to_datetime(df['timestamp'])
                
                # Handle timezone conversion if upload session has timezone info
                if file_upload and file_upload.session:
                    session_timezone = file_upload.session.timezone
                    timezone_map = {
                        'EST': 'US/Eastern',
                        'EDT': 'US/Eastern', 
                        'CST': 'US/Central',
                        'CDT': 'US/Central',
                        'PST': 'US/Pacific',
                        'PDT': 'US/Pacific',
                        'UTC': 'UTC'
                    }
                    
                    source_tz = pytz.timezone(timezone_map.get(session_timezone, 'US/Eastern'))
                    df['timestamp'] = df['timestamp'].dt.tz_localize(source_tz).dt.tz_convert(pytz.UTC)
            
            # Create core records
            core_records = []
            for _, row in df.iterrows():
                core_records.append(Core(
                    id=uuid.uuid4(),
                    timestamp=row.get('timestamp'),
                    ap_id=row.get('ap_id', ''),
                    device_id=row.get('device_id', ''),
                    action_type=row.get('action_type', ''),
                    file_upload=file_upload
                ))
                
                # Batch insert every 1000 records
                if len(core_records) >= 1000:
                    Core.objects.bulk_create(core_records)
                    records_created += len(core_records)
                    core_records = []
            
            # Insert remaining records
            if core_records:
                Core.objects.bulk_create(core_records)
                records_created += len(core_records)
        
        return {'message': f'Successfully processed {records_created} core records'}
    
    @staticmethod
    def _process_geo_data(file, file_upload=None):
        """Process geographical data from CSV"""
        records_created = 0
        records_updated = 0
        
        with transaction.atomic():
            df = pd.read_csv(file)
            df.columns = df.columns.str.lower().str.strip()
            
            for _, row in df.iterrows():
                ap_id = row.get('ap_id')
                
                # Update or create geo record
                geo_record, created = GeoSpecial.objects.update_or_create(
                    ap_id=ap_id,
                    defaults={
                        'ap_coordinate': row.get('ap_coordinate', ''),
                        'location_geo_information': row.get('location_geo_information', ''),
                        'location_geo_type': row.get('location_geo_type', ''),
                        'location_feature': row.get('location_feature', ''),
                        'location_id': row.get('location_id', ''),
                        'file_upload': file_upload
                    }
                )
                
                if created:
                    records_created += 1
                else:
                    records_updated += 1
        
        return {
            'message': f'Successfully processed {records_created} new and {records_updated} updated geo records'
        }
    
    @staticmethod
    def _process_auto_detect(file, file_upload=None):
        """Auto-detect file type and process accordingly"""
        try:
            # Read first few lines to detect format
            df_sample = pd.read_csv(file, nrows=5)
            columns = df_sample.columns.str.lower()
            
            # Reset file pointer
            file.seek(0)
            
            # Detect based on column names
            if 'location_geo_information' in columns or 'ap_coordinate' in columns:
                return FileProcessor._process_geo_data(file, file_upload)
            else:
                return FileProcessor._process_core_data(file, file_upload)
                
        except Exception as e:
            return {'error': f'Auto-detection failed: {str(e)}'}