"""
Generic file processing module for handling various file formats
"""
import os
import pandas as pd
import io
import csv
import uuid
import logging
import zipfile
from django.db import transaction
from django.utils.timezone import make_aware
from datetime import datetime
from .models import Core, GeoSpecial
from .wilson_processor import process_wilson_file

logger = logging.getLogger(__name__)

class FileProcessor:
    """
    A utility class for processing various file formats and extracting data
    for the WiLDash application.
    """
    
    @staticmethod
    def get_file_extension(file_name):
        """
        Get the file extension from a file name
        """
        if not file_name:
            return None
        return os.path.splitext(file_name)[1].lower()[1:]
    
    @staticmethod
    def detect_file_type(file):
        """
        Detect the file type based on file extension or content analysis
        Returns one of: 'csv', 'txt', 'log', 'zip', or 'unknown'
        """
        file_name = getattr(file, 'name', '')
        extension = FileProcessor.get_file_extension(file_name)
        
        # Map extension to a file type
        if extension == 'csv':
            return 'csv'
        elif extension == 'txt':
            return 'txt'
        elif extension == 'log':
            return 'log'
        elif extension == 'zip':
            return 'zip'
        
        # If extension is not recognized, try content analysis
        try:
            # Read first 100 bytes to detect content type
            file.seek(0)
            content_start = file.read(100)
            file.seek(0)  # Reset file position
            
            # Check for CSV structure (has commas)
            if b',' in content_start:
                return 'csv'
            # Check for common log file patterns
            elif (b'INFO' in content_start or 
                  b'ERROR' in content_start or 
                  b'WARNING' in content_start or
                  b'DEBUG' in content_start):
                return 'log'
            # ZIP file magic number check
            elif content_start.startswith(b'PK\x03\x04'):
                return 'zip'
        except Exception as e:
            logger.error(f"Error detecting file type: {str(e)}")
        
        # Default to txt for unrecognized types
        return 'txt'
    
    @staticmethod
    def process_file(file, data_type):
        """
        Process a file based on the specified data type
        """
        if data_type == 'core':
            return FileProcessor.process_core_data(file)
        elif data_type == 'geo':
            return FileProcessor.process_geo_data(file)
        elif data_type == 'wilson':
            return FileProcessor.process_wilson_data(file)
        elif data_type in ['txt', 'log']:
            return FileProcessor.process_text_data(file, data_type)
        elif data_type == 'all':
            # Auto-detect and process
            file_type = FileProcessor.detect_file_type(file)
            
            if file_type == 'csv':
                # Try to determine if this is core or geo data
                try:
                    file.seek(0)
                    columns = pd.read_csv(file, nrows=0).columns.str.lower()
                    file.seek(0)
                    
                    if 'ap_id' in columns and 'location_' in ','.join(columns):
                        return FileProcessor.process_geo_data(file)
                    elif 'ap_id' in columns and 'device_id' in columns:
                        return FileProcessor.process_core_data(file)
                    else:
                        # Generic CSV handling
                        return FileProcessor.process_core_data(file)
                except Exception as e:
                    logger.error(f"Error auto-detecting CSV type: {str(e)}")
                    return {'error': f"Could not auto-detect CSV type: {str(e)}"}
            
            elif file_type == 'zip':
                return FileProcessor.process_wilson_data(file)
            
            elif file_type in ['txt', 'log']:
                return FileProcessor.process_text_data(file, file_type)
            
            else:
                return {'error': "Unsupported file type"}
        
        else:
            return {'error': f"Unknown data type: {data_type}"}
    
    @staticmethod
    def process_core_data(file):
        """Process and save core data from CSV file"""
        total_records = 0

        with transaction.atomic():
            try:
                for chunk_df in pd.read_csv(file, chunksize=5000):
                    # Clean and standardize column names
                    chunk_df.columns = chunk_df.columns.str.lower().str.strip()

                    # Convert timestamps if needed
                    if 'timestamp' in chunk_df.columns:
                        chunk_df['timestamp'] = pd.to_datetime(chunk_df['timestamp'])

                    # Create records
                    core_records = []
                    for _, row in chunk_df.iterrows():
                        core_records.append(Core(
                            id=uuid.uuid4(),
                            timestamp=row.get('timestamp'),
                            ap_id=row.get('ap_id'),
                            device_id=row.get('device_id'),
                            action_type=row.get('action_type')
                        ))

                    # Bulk create
                    Core.objects.bulk_create(core_records, batch_size=1000)
                    total_records += len(core_records)
                
                return {'message': f'Successfully processed {total_records} core records'}
            except Exception as e:
                logger.error(f"Error processing core data: {str(e)}")
                raise Exception(f"Error processing core data: {str(e)}")

    @staticmethod
    def process_geo_data(file):
        """Process and save geo special data from CSV file"""
        total_records = 0
        updated_records = 0

        try:
            with transaction.atomic():
                for chunk_df in pd.read_csv(file, chunksize=5000):
                    # Clean and standardize column names
                    chunk_df.columns = chunk_df.columns.str.lower().str.strip()

                    # Create records
                    for _, row in chunk_df.iterrows():
                        ap_id = row.get('ap_id')

                        # Check if record with this ap_id already exists
                        existing_record = GeoSpecial.objects.filter(ap_id=ap_id).first()

                        if existing_record:
                            # Update existing record
                            existing_record.ap_coordinate = row.get('ap_coordinate', existing_record.ap_coordinate)
                            existing_record.location_geo_information = row.get('location_geo_information',
                                                                            existing_record.location_geo_information)
                            existing_record.location_geo_type = row.get('location_geo_type',
                                                                        existing_record.location_geo_type)
                            existing_record.location_feature = row.get('location_feature',
                                                                    existing_record.location_feature)
                            existing_record.location_id = row.get('location_id', existing_record.location_id)
                            existing_record.save()
                            updated_records += 1
                        else:
                            # Create new record
                            new_record = GeoSpecial(
                                id=uuid.uuid4(),
                                ap_id=ap_id,
                                ap_coordinate=row.get('ap_coordinate', ''),
                                location_geo_information=row.get('location_geo_information', ''),
                                location_geo_type=row.get('location_geo_type', ''),
                                location_feature=row.get('location_feature', ''),
                                location_id=row.get('location_id', '')
                            )
                            new_record.save()
                            total_records += 1

            return {
                'message': f'Successfully processed {total_records} new geo records and updated {updated_records} existing records'
            }
        except Exception as e:
            # Re-raise with more context
            logger.error(f"Error processing geo data: {str(e)}")
            raise Exception(f"Error processing geo data: {str(e)}")
    
    @staticmethod
    def process_wilson_data(file, file_upload=None):
        """Process Wilson WiFi log data from ZIP file"""
        try:
            with transaction.atomic():
                # Process Wilson data using adapted module
                # Pass the file_upload parameter to process_wilson_file
                records_count, message = process_wilson_file(file, file_upload)

                return {
                    'message': message,
                    'records_processed': records_count
                }
        except Exception as e:
            logger.error(f"Error processing Wilson data: {str(e)}")
            raise Exception(f"Error processing Wilson data: {str(e)}")

    @staticmethod
    def process_text_data(file, file_type):
        """
        Process log or txt files - performs basic parsing and extracts
        structured data when possible
        """
        total_records = 0
        core_records = []
        
        try:
            with transaction.atomic():
                # Read file content
                file_content = file.read()
                
                # Try to decode with different encodings
                content = None
                for encoding in ['utf-8', 'latin-1', 'cp1252']:
                    try:
                        content = file_content.decode(encoding)
                        break
                    except UnicodeDecodeError:
                        continue
                
                if content is None:
                    raise Exception("Could not decode file content with any supported encoding")
                
                # Split into lines
                lines = content.splitlines()
                
                # Simple detection for different log formats
                if file_type == 'log':
                    # Try to extract log records - this is a simple example
                    # that should be customized based on actual log formats
                    for line in lines:
                        # Skip empty lines
                        if not line.strip():
                            continue
                            
                        # Try to extract timestamp, device info, and action
                        parts = line.split()
                        if len(parts) >= 4:
                            # Very basic parsing - adjust based on your actual log format
                            try:
                                # Try to extract date and time
                                timestamp_str = f"{parts[0]} {parts[1]}"
                                try:
                                    timestamp = datetime.strptime(timestamp_str, "%Y-%m-%d %H:%M:%S")
                                    timestamp = make_aware(timestamp)
                                except ValueError:
                                    # Try another common format
                                    try:
                                        timestamp = datetime.strptime(timestamp_str, "%b %d %H:%M:%S")
                                        timestamp = make_aware(timestamp)
                                    except ValueError:
                                        # Use current time if parsing fails
                                        timestamp = datetime.now()
                                        timestamp = make_aware(timestamp)
                                
                                # Try to extract device ID and AP ID
                                device_id = None
                                ap_id = None
                                action_type = None
                                
                                # Look for MAC addresses (simple regex pattern)
                                for part in parts:
                                    if ':' in part and len(part) >= 12:
                                        if device_id is None:
                                            device_id = part
                                        elif ap_id is None:
                                            ap_id = part
                                
                                # Look for action type keywords
                                if 'connect' in line.lower():
                                    action_type = 'connect'
                                elif 'disconnect' in line.lower():
                                    action_type = 'disconnect'
                                elif 'associated' in line.lower():
                                    action_type = 'connect'
                                elif 'disassociated' in line.lower() or 'deauthenticated' in line.lower():
                                    action_type = 'disconnect'
                                
                                # Use default values if extraction failed
                                if device_id is None:
                                    device_id = f"unknown-{uuid.uuid4().hex[:8]}"
                                if ap_id is None:
                                    ap_id = f"unknown-ap-{uuid.uuid4().hex[:8]}"
                                if action_type is None:
                                    action_type = 'unknown'
                                
                                # Create Core record
                                core_records.append(Core(
                                    id=uuid.uuid4(),
                                    timestamp=timestamp,
                                    ap_id=ap_id,
                                    device_id=device_id,
                                    action_type=action_type
                                ))
                                
                                # Batch insert when buffer reaches 1000 records
                                if len(core_records) >= 1000:
                                    Core.objects.bulk_create(core_records)
                                    total_records += len(core_records)
                                    core_records = []
                            except Exception as e:
                                # Skip records that can't be parsed properly
                                logger.error(f"Error parsing log record: {str(e)}")
                                continue
                
                # For simple text files (not logs), try to parse as CSV
                elif file_type == 'txt':
                    # Try to detect if it's a CSV in disguise
                    sample = '\n'.join(lines[:10])
                    delimiter = None
                    
                    # Check for common CSV delimiters
                    for delim in [',', '\t', ';', '|']:
                        if delim in sample:
                            delimiter = delim
                            break
                    
                    if delimiter:
                        # Parse as delimited text file
                        try:
                            parsed_data = pd.read_csv(
                                io.StringIO(content), 
                                delimiter=delimiter,
                                error_bad_lines=False,
                                warn_bad_lines=True
                            )
                            
                            # Check if it has core data columns
                            columns = parsed_data.columns.str.lower()
                            if 'ap_id' in columns and 'device_id' in columns:
                                # Process as core data
                                for _, row in parsed_data.iterrows():
                                    try:
                                        # Try to get timestamp
                                        timestamp = row.get('timestamp')
                                        if not timestamp:
                                            # Use current time as default
                                            timestamp = datetime.now()
                                            timestamp = make_aware(timestamp)
                                        else:
                                            # Convert to datetime if it's not already
                                            if not isinstance(timestamp, datetime):
                                                timestamp = pd.to_datetime(timestamp)
                                                if timestamp.tzinfo is None:
                                                    timestamp = make_aware(timestamp)
                                        
                                        core_records.append(Core(
                                            id=uuid.uuid4(),
                                            timestamp=timestamp,
                                            ap_id=row.get('ap_id'),
                                            device_id=row.get('device_id'),
                                            action_type=row.get('action_type', 'unknown')
                                        ))
                                    except Exception as e:
                                        logger.error(f"Error processing row: {str(e)}")
                                        continue
                        except Exception as e:
                            logger.error(f"Error parsing delimited text file: {str(e)}")
                    else:
                        # Process as unstructured text - extract whatever we can
                        for i, line in enumerate(lines):
                            if not line.strip():
                                continue
                                
                            # Look for potential patterns in the unstructured text
                            # Simplified example - extend this based on your text patterns
                            try:
                                # Create a record with whatever we can extract
                                # This is a very basic example and should be customized
                                core_records.append(Core(
                                    id=uuid.uuid4(),
                                    timestamp=make_aware(datetime.now()),
                                    ap_id=f"text-derived-ap-{i}",
                                    device_id=f"text-derived-device-{i}",
                                    action_type='text_record'
                                ))
                            except Exception as e:
                                logger.error(f"Error processing text line: {str(e)}")
                                continue
                
                # Insert any remaining records
                if core_records:
                    Core.objects.bulk_create(core_records)
                    total_records += len(core_records)
                
                return {
                    'message': f'Successfully processed {total_records} records from {file_type} file',
                    'records_processed': total_records
                }
                
        except Exception as e:
            logger.error(f"Error processing {file_type} file: {str(e)}")
            raise Exception(f"Error processing {file_type} file: {str(e)}")
