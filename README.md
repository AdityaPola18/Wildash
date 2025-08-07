# WiLDash_full

# Charlotte GIS Web Application Introduction...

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

## Next step

### Test Examples

1. **Login API**

   POST `http://localhost:8000/api/authe/authe/login/`
   
   Body (raw JSON):
   ```json
   {
     "username": "uncc",
     "password": "uncc"
   }
   ```
   
   Copy `tokens.access`, Collection → Edit → Variables, add "token" and paste

2. **Data Upload API**

   POST `http://localhost:8000/api/data/upload/`
   
   Headers: `Authorization: Bearer {{token}}`
   
   Body (form-data):
   - file: `[user/core/geo_test_data.csv]`
   - type: `user/core/geo`