"""
Module for processing Wilson WiFi log data.
Adapted from wilson_log_process.py
"""
import pandas as pd
import ast
import io
import zipfile
from django.utils.timezone import make_aware
from datetime import datetime
import pytz
import uuid
import logging
from apps.data.models import Core

logger = logging.getLogger(__name__)

def get_ip(x):
    """Extract AP ID from log line."""
    temp = x.split('\t')
    ap_id = temp[2]
    return ap_id

def get_am_pm(x):
    """Extract time of day from log line."""
    tod = x.split('\t')[0]
    return tod

def get_client(x):
    """Extract client MAC address from log line."""
    if "}" not in x:
        x = x + '"}'
    try:
        x = ast.literal_eval(x)
        if 'mac' not in x.keys():
            client_id = "0000"
        else:
            client_id = x['mac']
    except (SyntaxError, ValueError):
        client_id = "0000"
    return client_id

def get_event_type(x):
    """Extract event type from log line."""
    if "}" not in x:
        x = x + '"}'
    try:
        if 'event_type' not in x:
            event_type = "0000"
        else:
            x = ast.literal_eval(x)
            event_type = x['event_type']
    except (SyntaxError, ValueError):
        event_type = "0000"
    return event_type

def process_daemon_info(daemon_info):
    """Process daemon info log lines."""
    df_daemon_info = pd.DataFrame([line.split(' ') for line in daemon_info])
    if df_daemon_info.empty:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    # Add index check for column 9
    if len(df_daemon_info.columns) > 9:
        df_daemon_info[9] = df_daemon_info[9].str.join('').str.replace(r"\n", "")
        df_daemon_info[9] = df_daemon_info[9].str.join('').str.replace(r"\r", "")
        df = df_daemon_info.loc[(df_daemon_info[9] == 'disassociated') |
                               (df_daemon_info[9] == 'associated') |
                               (df_daemon_info[9] == 'deauthenticated')]
    else:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    if df.empty:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    df['tod'] = df[2].apply(get_am_pm)  # Extract AM or PM for date time
    df['DateTime'] = pd.to_datetime(df[0] + ' ' + df[1] + ' ' + df['tod'], errors='coerce')  # Get datetime

    df['ApId'] = df[2].apply(get_ip)  # Get ApId
    df['ClientId'] = df[6]  # Get ClientId

    # Extract 'DateTime', 'ClientId','ApId','Action' from dataframe
    df_action = df[['DateTime', 'ClientId', 'ApId', 9]]
    df_action = df_action.rename(columns={9: 'Action'})

    # Classify action type
    df_action.loc[(df_action['Action'] == 'disassociated') |
                  (df_action['Action'] == 'deauthenticated'), 'Action'] = 'disconnect'
    df_action.loc[df_action['Action'] == 'associated', 'Action'] = 'connect'

    return df_action

def process_user_info(user_info):
    """Process user info log lines."""
    if not user_info:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    df_user_info = pd.DataFrame([line.split(' ') for line in user_info])
    if df_user_info.empty:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    df_user_info['tod'] = df_user_info[2].apply(get_am_pm)
    df_user_info['DateTime'] = pd.to_datetime(df_user_info[0] + ' ' + df_user_info[1] + ' ' + df_user_info['tod'], errors='coerce')

    # Handle potential indexing issues safely
    if len(df_user_info.columns) <= 5:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    try:
        df = df_user_info.loc[(df_user_info[1] != ":") &
                              (df_user_info[1] != "libubnt[15066]:") &
                              (df_user_info[1] != "libubnt[2423]:")]
        df = df.loc[df[5] == '[STA-TRACKER].stahtd_dump_event():']
    except KeyError:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    if df.empty:
        return pd.DataFrame(columns=['DateTime', 'ClientId', 'ApId', 'Action'])

    # Get ClientId
    df['ClientId'] = df[6].apply(get_client)
    df = df.loc[df['ClientId'] != "0000"]  # Filter out message that does not have client id

    # Get event type for related record
    df['event_type'] = df[6].apply(get_event_type)

    # Get ApId
    df['ApId'] = df[2].apply(get_ip)

    # Extract wanted attribute
    df_action = df[['DateTime', 'ClientId', 'event_type', 'ApId']]

    # Keep event type if it is in one of the following: 'failure','sta_leave','sta_roam','success'
    df_action = df_action.loc[df_action['event_type'].isin(['failure', 'sta_leave', 'sta_roam', 'success'])]

    # Set Action as connect if the event type is success; otherwise set event type as disconnect
    df_action['Action'] = 'disconnect'
    df_action.loc[df_action['event_type'] == 'success', 'Action'] = 'connect'
    df_action = df_action[['DateTime', 'ClientId', 'ApId', 'Action']]

    return df_action

def process_wilson_file(file, upload_session=None):
    """Process a Wilson data file and extract the connection data."""
    user_info = []
    daemon_info = []

    # Get file extension
    file_name = file.name.lower()
    file_extension = file_name.split('.')[-1]

    try:
        if file_extension == 'zip':
            # Process zip file
            try:
                with zipfile.ZipFile(file, 'r') as z:
                    try:
                        with z.open('strFile.txt', 'r') as f:
                            for line in f:
                                line = str(line, encoding='utf-8')
                                if 'User.Info' in line:
                                    user_info.append(line)
                                if 'Daemon.Info' in line:
                                    daemon_info.append(line)
                    except KeyError:
                        logger.error("strFile.txt not found in zip file")
                        return 0, "strFile.txt not found in zip file"
            except zipfile.BadZipFile:
                logger.error("Invalid zip file format")
                return 0, "Invalid zip file format"
        elif file_extension in ['txt', 'log']:
            # Process txt or log file directly
            # Reset file pointer to the beginning
            file.seek(0)
            for line in file:
                try:
                    # Convert bytes to string if necessary
                    if isinstance(line, bytes):
                        line = line.decode('utf-8')
                    elif not isinstance(line, str):
                        line = str(line)

                    # Remove any trailing newlines
                    line = line.strip()

                    if 'User.Info' in line:
                        user_info.append(line)
                    if 'Daemon.Info' in line:
                        daemon_info.append(line)
                except UnicodeDecodeError:
                    # Skip lines that can't be decoded
                    continue
        else:
            logger.error(f"Unsupported file format: {file_extension} for Wilson data")
            return 0, f"Unsupported file format: {file_extension} for Wilson data"
    except Exception as e:
        logger.error(f"Error reading file: {str(e)}")
        return 0, f"Error reading file: {str(e)}"

    # Process daemon and user info
    try:
        df_action1 = process_daemon_info(daemon_info)
        df_action2 = process_user_info(user_info)

        # Combine results and remove duplicates
        df_all = pd.concat([df_action1, df_action2])
        df_all = df_all.drop_duplicates()

        # Transform into Core model records
        core_records = []
        total_records = 0

        for _, row in df_all.iterrows():
            if pd.isna(row['DateTime']):
                continue

            timestamp = row['DateTime']
            # Convert timestamp with proper timezone handling
            if timestamp.tzinfo is None:
                # Get the data timezone from upload session
                data_timezone = upload_session.timezone if upload_session else 'EST'
                timezone_map = {
                    'EST': 'US/Eastern',
                    'EDT': 'US/Eastern', 
                    'CST': 'US/Central',
                    'CDT': 'US/Central',
                    'PST': 'US/Pacific',
                    'PDT': 'US/Pacific',
                    'UTC': 'UTC'
                }
                
                # Convert data timezone to UTC for storage
                source_tz = pytz.timezone(timezone_map.get(data_timezone, 'US/Eastern'))
                timestamp = source_tz.localize(timestamp)
                timestamp = timestamp.astimezone(pytz.UTC)

            core_records.append(Core(
                id=uuid.uuid4(),
                timestamp=timestamp,
                ap_id=row['ApId'],
                device_id=row['ClientId'],
                action_type=row['Action']
            ))

            # Batch insert when buffer reaches 1000 records
            if len(core_records) >= 1000:
                Core.objects.bulk_create(core_records)
                total_records += len(core_records)
                core_records = []

        # Insert any remaining records
        if core_records:
            Core.objects.bulk_create(core_records)
            total_records += len(core_records)

        return total_records, f"Successfully processed {total_records} records from Wilson data"

    except Exception as e:
        logger.error(f"Error processing Wilson data: {str(e)}")
        return 0, f"Error processing Wilson data: {str(e)}"