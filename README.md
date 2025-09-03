# WiLDash Web Application

## Introduction
WiLDash is a web-based Geographic Information System (GIS) application that processes and displays WiFi access point data. It helps analyze WiFi network data and show it on maps.

### What it does:
The system handles different types of data files, including WiFi access point logs and location information. Users can upload CSV files, ZIP files, or log files containing WiFi access point data. The system automatically processes these files to find meaningful patterns about how clients move between access points and use the network.
Location mapping:
WiFi access point logs usually don't include location information. If users can provide a CSV file with geographic location data, the system can build actual maps showing where access points are located.

### System structure:

Backend: Uses Django REST API with SQLite database for data storage. Provides APIs for user login, data upload, and data retrieval.

Frontend: Built with React and Material-UI. Offers easy-to-use interfaces for uploading data and interactive visualizations using D3.js, Leaflet maps, and Recharts.

### Data processing:
The backend can handle multiple data formats through set methods, including:

Core WiFi connection logs (timestamps, AP ID, device ID, operation type)
Geographic data (AP coordinates, location information)

The system automatically detects file types and extracts structured data from various log formats. Currently, it uses a manual method for testing with several test case formats. In the future, it will expand to more advanced methods, so the development keeps this area flexible for expansion.

### Visualization:
Users can view data through multiple visualization types: Interactive maps, Network diagrams, Time analysis charts, and Statistical dashboards

### User authentication:
The application includes a complete authentication system with user registration, login, and JWT-based session management. Users can create upload sessions to organize data, track file uploads, and maintain separate datasets for different analysis projects. Each user's data is isolated and secure.

## Prerequisites

- **Node.js**: Version 16.x or higher - Download: [Node.js Official Website](https://nodejs.org/)
- Verify installation: `node --version`

## Installation

### 1. Backend Setup

```bash
# Open a new terminal and install Python dependencies
cd backend
pip install -r requirements.txt

# Set up database
python manage.py makemigrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

### 2. Frontend Setup

```bash
# Open a new terminal and navigate to frontend directory
cd frontend

# Install Node.js dependencies
npm install

# Start development server
npm start
```

## Some Learning Resources

- React Tuition: [Getting Started – React](https://legacy.reactjs.org/docs/getting-started.html)
- A simple react project: [Counter application](https://github.com/QingrongY/ReactExample)
- React with Django project example: [How To Build a To-Do application Using Django and React](https://www.digitalocean.com/community/tutorials/build-a-to-do-application-using-django-and-react)

## API Documentation

Once the backend server is running, you can access the API documentation at:

- Swagger UI: http://localhost:8000/api/docs/
- ReDoc: http://localhost:8000/api/redoc/

## Development URLs

- Backend API: http://localhost:8000/
- Frontend Development Server: http://localhost:3000/
- Admin Interface: http://localhost:8000/admin/

## Support

For support, email yqingron@charlotte.edu or create an issue in the GitHub repository.

## Database Schema

### 1. User Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique user identifier | 550e8400-e29b-41d4-a716-446655440000 |
| username | VARCHAR(150) | User's login name | john_doe |
| email | VARCHAR(254) | Email address | john@example.com |
| password | VARCHAR(128) | Hashed password | hash_password_string |
| first_name | VARCHAR(150) | First name | John |
| last_name | VARCHAR(150) | Last name | Doe |
| organization_type | VARCHAR(100) | Type of organization | Government, Academia, Company |
| organization_name | VARCHAR(255) | Name of organization | UNC Charlotte |
| date_joined | TIMESTAMP | Registration date | 2024-01-21 10:00:00 |
| last_login | TIMESTAMP | Last login timestamp | 2024-01-21 15:30:00 |
| is_active | BOOLEAN | Account status | true |

### 2. Core Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique record identifier | 550e8400-e29b-41d4-a716-446655440000 |
| timestamp | TIMESTAMP | Record timestamp | 2024-01-21 14:30:00 |
| ap_id | VARCHAR(255) | Access point identifier | AP_001_BUILDING_A |
| device_id | VARCHAR(255) | Device MAC or hash | 00:1A:2B:3C:4D:5E or hash_string |
| action_type | VARCHAR(50) | Action type | connection/connection_lost, detection/detection_lost |

### 3. Geo Special Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique geo record identifier | 550e8400-e29b-41d4-a716-446655440000 |
| ap_id | VARCHAR(255) | Access point identifier | AP_001_BUILDING_A |
| ap_coordinate | DECIMAL(10,7) | Combined latitude and longitude coordinates of ap | 39.9042345,116.4074963 |
| location_geo_information | VARCHAR(255) | Well-known text (WKT) representation of geometry of location | "POINT(116.4074963 39.9042345)" or "POLYGON((...))" |
| location_geo_type | VARCHAR(255) | Category of the location (e.g., public transit, parking, office) | "office_building", "shopping_mall", "parking_lot" |
| location_feature | STRING | Flexible identifier for floor/room/unit number | "Floor 3", "#123", "Unit B", "Room 301" |
| location_id | STRING | Third-party location service unique identifier | "ChIJN1t_tDeuEmsRUsoyG83frY4" (Google Places ID) |


## New Database Schema

***Raw Log Files*** → Text Processing → ***Clean Log*** → LLM Processing → ***Event CSV*** ( + ***Spatial data file*** → merging) → standardize → ***Final CSV*** → Visualization

### 1. User Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique user identifier | 550e8400-e29b-41d4-a716-446655440000 |
| username | VARCHAR(150) | User's login name | john_doe |
| email | VARCHAR(254) | Email address | john@example.com |
| password | VARCHAR(128) | Hashed password | hash_password_string |
| first_name | VARCHAR(150) | First name | John |
| last_name | VARCHAR(150) | Last name | Doe |
| organization_type | VARCHAR(100) | Type of organization | Government, Academia, Company |
| organization_name | VARCHAR(255) | Name of organization | UNC Charlotte |
| date_joined | TIMESTAMP | Registration date | 2024-01-21 10:00:00 |
| last_login | TIMESTAMP | Last login timestamp | 2024-01-21 15:30:00 |
| is_active | BOOLEAN | Account status | true |

### 2. Session Management Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique session identifier | 550e8400-e29b-41d4-a716-446655440000 |
| user_id | UUID | Reference to user | 550e8400-e29b-41d4-a716-446655440000 |
| name | VARCHAR(255) | Session name | Wilson Data Analysis - 2024-01-21 |
| description | TEXT | Session description | Morning rush hour analysis |
| timezone | VARCHAR(10) | Data timezone | EST, UTC, PST |
| created_at | TIMESTAMP | Session creation time | 2024-01-21 10:00:00 |
| updated_at | TIMESTAMP | Last update time | 2024-01-21 15:30:00 |

### 3. File Upload Database

| Field Name        | Data Type    | Description                 | Example |
|-------------------|--------------|-----------------------------| --- |
| id                | UUID         | Unique file identifier      | 550e8400-e29b-41d4-a716-446655440000 |
| session_id        | UUID         | Reference to upload session | 550e8400-e29b-41d4-a716-446655440000 |
| file_name         | VARCHAR(255) | Original file name          | wilson_data_20240121.zip |
| file_type         | VARCHAR(50)  | File type identifier        | wilson, core, geo, raw_log |
| processing_status | VARCHAR(50)  | Current processing status   | uploaded, processing, completed, failed |
| processed_records | INTEGER      | Number of processed records | 15432 |
| created_at        | TIMESTAMP    | Upload timestamp            | 2024-01-21 10:00:00 |
| raw_data          | -            | U-                          | 2024-01-21 10:00:00 |


### 4. Processed Log Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique log identifier | 550e8400-e29b-41d4-a716-446655440000 |
| file_id | UUID | Reference to source file | 550e8400-e29b-41d4-a716-446655440000 |
| processed_content | TEXT | Cleaned log text content | 2024-01-21 08:00:00 INFO: Client connected to AP... |
| processing_method | VARCHAR(50) | Processing method used | text_cleaner_v1, wilson_parser |
| processing_status | VARCHAR(50) | Processing status | completed, failed, pending |
| created_at | TIMESTAMP | Processing timestamp | 2024-01-21 10:05:00 |

### 5. WiFi Event Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique event identifier | 550e8400-e29b-41d4-a716-446655440000 |
| timestamp | TIMESTAMP | Event occurrence time | 2024-01-21 08:00:00 |
| ap_id | VARCHAR(255) | Access point identifier | library_ap_01, student_union_main |
| client_id_hash | VARCHAR(255) | Hashed device identifier | abc123def456789... |
| action_type | VARCHAR(50) | Event type | connect, disconnect, roam |

### 6. Spatial Mapping Database

| Field Name               | Data Type | Description | Example |
|--------------------------| --- | --- | --- |
| id                       | UUID | Unique mapping identifier | 550e8400-e29b-41d4-a716-446655440000 |
| ap_id                    | VARCHAR(255) | Access point identifier | library_ap_01 |
| building_name            | VARCHAR(255) | Building/location name | Atkins Library |
| ap_coordinate            | VARCHAR(50) | AP coordinates (lat,lng) | 35.2271,-80.8431 |
| location_geo_information | TEXT | WKT geometry representation | POINT(-80.8431 35.2271) |
| location_geo_type        | VARCHAR(255) | Location category | library, office_building, dining |
| location_feature         | VARCHAR(255) | Floor/room identifier | Floor 3, Room 301, Main Lobby |
| location_id              | VARCHAR(255) | External location service ID | ChIJN1t_tDeuEmsRUsoyG83frY4 |
| file_name*               | UUID | Reference to source file | 550e8400-e29b-41d4-a716-446655440000 |
| created_at               | TIMESTAMP | Record creation time | 2024-01-21 10:15:00 |

### 7. Analyzed Flow Database

| Field Name | Data Type | Description | Example |
| --- | --- | --- | --- |
| id | UUID | Unique stay identifier | 550e8400-e29b-41d4-a716-446655440000 |
| session_id | UUID | Reference to upload session | 550e8400-e29b-41d4-a716-446655440000 |
| user_index_hash | VARCHAR(255) | Hashed user identifier | user_001, user_abc123 |
| starttime | TIMESTAMP | Stay start time | 2024-01-21 08:00:00 |
| endtime | TIMESTAMP | Stay end time | 2024-01-21 10:30:00 |
| duration | INTEGER | Stay duration in seconds | 9000 |
| start_building | VARCHAR(255) | Starting location name | Atkins Library |
| end_building | VARCHAR(255) | Ending location name | Student Union |
| mode | INTEGER | Movement/stay type identifier | 1, 2, 3 |
| start_lat | DECIMAL(10,7) | Starting location latitude | 35.2271000 |
| start_lng | DECIMAL(10,7) | Starting location longitude | -80.8431000 |
| end_lat | DECIMAL(10,7) | Ending location latitude | 35.2089000 |
| end_lng | DECIMAL(10,7) | Ending location longitude | -80.8414000 |
| distance | DECIMAL(10,2) | Distance between locations (meters) | 850.75 |
| created_at | TIMESTAMP | Record creation time | 2024-01-21 10:20:00 |

### Data Processing Pipeline

**Input Format (Raw Log):**
```
2024-01-21 08:00:00 INFO: Device MAC:xx:xx:xx:xx:xx:xx connected to AP library_main
2024-01-21 08:05:00 INFO: Device MAC:xx:xx:xx:xx:xx:xx signal strength updated
```

**Intermediate Format (WiFi Events CSV):**
```csv
timestamp,ap_id,client_id_hash,action_type
2024-01-21 08:00:00,library_main,abc123def456,connect
2024-01-21 10:30:00,library_main,abc123def456,disconnect
```

**Final Format (Analyzed Flow CSV):**
```csv
User_Index,Starttime,Endtime,Startbuilding,Endbuilding,Mode,Startlat,Startlng,Endlat,Endlng
user_001,2024-01-21 08:00:00,2024-01-21 10:30:00,Atkins Library,Student Union,2,35.2271,-80.8431,35.2089,-80.8414
```
