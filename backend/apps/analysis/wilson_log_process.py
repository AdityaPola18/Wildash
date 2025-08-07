import pandas as pd
import csv
import numpy as np
from os import listdir
import ast
from os.path import isfile, join
import io
import zipfile38

import warnings
warnings.filterwarnings("ignore")

def get_ip(x):
    temp = x.split('\t')
    ApId = temp[2]
    #ClientId = temp[3].split(',')[1]
    return ApId

def get_am_pm(x):
    tod = x.split('\t')[0]
    return tod

def get_client(x):
    #print(x)
    if "}" not in x:
         x= x + '"}'
    # if 'mac' not in x:
    #     clientid = 0000
    # else:
    x = ast.literal_eval(x)
    if 'mac' not in x.keys():
        clientid = 0000
    else:
        clientid = x['mac']
    return clientid

def get_event_type(x):
    #print(x)
    if "}" not in x:
         x= x + '"}'
    if 'event_type' not in x:
        event_type = 0000
    else:
        x = ast.literal_eval(x)
        event_type = x['event_type']
    return event_type

def process_daemon_info(daemon_info):
    df_daemon_info = pd.DataFrame([line.split(' ') for line in daemon_info])
    df_daemon_info[9]= df_daemon_info[9].str.join('').str.replace(r"\n", "")
    df_daemon_info[9] = df_daemon_info[9].str.join('').str.replace(r"\r", "")
    df = df_daemon_info.loc[(df_daemon_info[9] == 'disassociated') | (df_daemon_info[9] == 'associated') | (
                df_daemon_info[9] == 'deauthenticated')]
    df['tod'] = df[2].apply(get_am_pm)  ## extract AM or PM for date time
    df['DateTime'] = df[0] + ' ' + df[1] + ' ' + df['tod']  ## get datetime for each message

    df['ApId'] = df[2].apply(get_ip)  # get ApId
    df['ClientId'] = df[6]  # get ClientId

    df_action = df[['DateTime', 'ClientId', 'ApId',
                    9]]  ## Extract 'DateTime', 'ClientId','ApId','Action' from dataframe, '9' is the original column index
    df_action = df_action.rename(columns={9: 'Action'})
    ##If the Action is disassociated or deauthenticated, classify it as disconnect, if the Action is associated, classify it as connect
    df_action['Action'].loc[
        (df_action['Action'] == 'disassociated') | (df_action['Action'] == 'deauthenticated')] = 'disconnect'
    df_action['Action'].loc[df_action['Action'] == 'associated'] = 'connect'

    return df_action


def process_user_info(user_info):
    df_user_info = pd.DataFrame([line.split(' ') for line in user_info])
    df_user_info['tod'] = df_user_info[2].apply(get_am_pm)
    df_user_info['DateTime'] = df_user_info[0] + ' ' + df_user_info[1] + ' ' + df_user_info['tod']
    df = df_user_info.loc[(df_user_info[1] != ":") & (df_user_info[1] != "libubnt[15066]:") & (df_user_info[1] != "libubnt[2423]:")]
    df = df.loc[df[5] == '[STA-TRACKER].stahtd_dump_event():']
    ## Get ClientId
    df['ClientId'] = df[6].apply(get_client)
    df = df.loc[df['ClientId'] != 0000]  ## Filter out message that does not have client id
    ##Get event type for related record
    df['event_type'] = df[6].apply(get_event_type)
    df['DateTime'] = pd.to_datetime(df['DateTime'])
    ##Get ApId
    df['ApId'] = df[2].apply(get_ip)
    ## Extract wanted attribute
    df_action = df[['DateTime', 'ClientId', 'event_type', 'ApId']]
    ## Keep event type if it is in one of the following: 'failure','sta_leave','sta_roam','success'
    df_action = df_action.loc[df_action['event_type'].isin(['failure', 'sta_leave', 'sta_roam', 'success'])]
    ## Set Action as connect if the event type is success; otherwise set event type as disconnect
    df_action['Action'] = 'disconnect'
    df_action['Action'].loc[df_action['event_type'] == 'success'] = 'connect'
    df_action = df_action[['DateTime', 'ClientId', 'ApId', 'Action']]
    return df_action


path = '/home/yyuan7/Documents/wilson_data/City of Wilson Wifi Data - 2/'

folders = listdir(path)
folders.sort()



for each in folders:
    user_info = []
    daemon_info = []
    file = path + each
    code = each.split('_')[1].split('.')[0]
    print(code)
    # if int(code) >= 5:
    #     break
    with zipfile38.ZipFile(file, 'r') as z:
        with z.open('strFile.txt','r') as f:
            for line in f:
                line = str(line, encoding='utf-8')
                if 'User.Info' in line:
                    user_info.append(line)
                if 'Daemon.Info' in line:
                    daemon_info.append(line)

        df_action1 = process_daemon_info(daemon_info)
        df_action2 = process_user_info(user_info)

        df_all = pd.concat([df_action1, df_action2])
        df_all = df_all.drop_duplicates()
        filename = '/home/yyuan7/Documents/wilson_data/user_connection_file/user_connection_' + code +'.csv'
        df_all.to_csv(filename, index=False)