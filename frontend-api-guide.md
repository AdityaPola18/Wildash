# WebGIS Frontend API Integration Guide

This guide provides frontend developers with instructions on how to integrate with the WebGIS backend API. It covers authentication, data uploading, and data retrieval functionality.

## Table of Contents
1. [API Overview](#api-overview)
2. [Authentication](#authentication)
3. [Data Upload](#data-upload)
4. [Data Retrieval](#data-retrieval)
5. [Error Handling](#error-handling)
6. [Complete Examples](#complete-examples)

## API Overview

The WebGIS API is based on a RESTful architecture and uses JWT (JSON Web Tokens) for authentication. All API endpoints are prefixed with `/api/`.

Base URL: `http://localhost:8000` (development)

### Main API Endpoints

| Category | Endpoint | Method | Purpose |
|----------|----------|--------|---------|
| Authentication | `/api/authe/authe/register/` | POST | Register a new user |
| Authentication | `/api/authe/authe/login/` | POST | Log in and get tokens |
| Authentication | `/api/authe/authe/refresh/` | POST | Refresh access token |
| Authentication | `/api/authe/authe/me/` | GET | Get current user info |
| Data | `/api/data/upload/` | POST | Upload data files (CSV) |
| Data | `/api/data/core/` | GET | Get core data records |
| Data | `/api/data/geo/` | GET | Get geo-spatial records |

## Authentication

### Registration

To register a new user:

```javascript
import axios from 'axios';

async function registerUser(userData) {
  try {
    const response = await axios.post('http://localhost:8000/api/authe/authe/register/', {
      username: userData.username,
      email: userData.email,
      password: userData.password,
      first_name: userData.firstName,
      last_name: userData.lastName,
      organization_type: userData.orgType,  // 'government', 'academia', or 'company'
      organization_name: userData.orgName
    });
    
    // Store tokens in localStorage
    localStorage.setItem('tokens', JSON.stringify(response.data.tokens));
    
    return response.data.user;
  } catch (error) {
    console.error('Registration error:', error.response?.data || error.message);
    throw error;
  }
}
```

### Login

To log in an existing user:

```javascript
async function loginUser(username, password) {
  try {
    const response = await axios.post('http://localhost:8000/api/authe/authe/login/', {
      username,
      password
    });
    
    // Store tokens in localStorage
    localStorage.setItem('tokens', JSON.stringify(response.data.tokens));
    
    return response.data.user;
  } catch (error) {
    console.error('Login error:', error.response?.data || error.message);
    throw error;
  }
}
```

### Setting Up Authentication Headers

Add this interceptor to your axios configuration:

```javascript
// Add axios interceptor for token handling
axios.interceptors.request.use(
  (config) => {
    const tokens = JSON.parse(localStorage.getItem('tokens'));
    if (tokens?.access) {
      config.headers.Authorization = `Bearer ${tokens.access}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
```

### Refreshing Tokens

When access token expires:

```javascript
async function refreshToken() {
  try {
    const tokens = JSON.parse(localStorage.getItem('tokens'));
    if (!tokens?.refresh) {
      throw new Error('No refresh token available');
    }
    
    const response = await axios.post('http://localhost:8000/api/authe/authe/refresh/', {
      refresh: tokens.refresh
    });
    
    // Update access token in storage
    tokens.access = response.data.access;
    localStorage.setItem('tokens', JSON.stringify(tokens));
    
    return response.data.access;
  } catch (error) {
    console.error('Token refresh error:', error.response?.data || error.message);
    // If refresh fails, redirect to login
    localStorage.removeItem('tokens');
    window.location.href = '/login';
    throw error;
  }
}
```

## Data Upload

### Uploading Data Files

The API accepts CSV files for both core data and geo-spatial data:

```javascript
async function uploadDataFile(file, fileType = 'all') {
  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', fileType); // 'core', 'geo', or 'all'
    
    const tokens = JSON.parse(localStorage.getItem('tokens'));
    if (!tokens?.access) {
      throw new Error('Authentication token not found');
    }
    
    const response = await axios.post('http://localhost:8000/api/data/upload/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        'Authorization': `Bearer ${tokens.access}`
      }
    });
    
    return response.data;
  } catch (error) {
    // Handle specific error types
    if (error.response?.data?.error?.includes('UNIQUE constraint failed')) {
      console.error('Upload error: Duplicate records detected');
      // Show appropriate message to user
      throw new Error('File contains duplicate records that already exist in the database');
    } else {
      console.error('Upload error:', error.response?.data || error.message);
      throw error;
    }
  }
}
```

### Expected File Formats

1. **Core Data CSV Format**:
   - Required columns: `timestamp`, `ap_id`, `device_id`, `action_type`
   - Example row: `2023-01-01 14:30:00,AP123,device456,connection`

2. **Geo Data CSV Format**:
   - Required columns: `ap_id`, `ap_coordinate`, `location_geo_information`, `location_geo_type`, `location_feature`, `location_id`
   - Example row: `AP123,35.2271,-80.8431,POINT(35.2271 -80.8431),office_building,Floor 3,location123`

### Handling Geo Data Duplicates

For geo data uploads, there's a unique constraint on `ap_id`. When uploading geo data that might contain duplicates:

```javascript
// Check before upload
if (fileType === 'geo') {
  const confirmUpload = window.confirm(
    'This action might replace existing geographic data records if they have the same identifiers. Continue?'
  );
  
  if (!confirmUpload) {
    return; // Cancel upload
  }
}

// Then proceed with upload...
```

## Data Retrieval

### Fetching Core Data

```javascript
async function getCoreData(filters = {}) {
  try {
    // Create query string from filters
    const params = new URLSearchParams();
    if (filters.ap_id) params.append('ap_id', filters.ap_id);
    if (filters.device_id) params.append('device_id', filters.device_id);
    if (filters.action_type) params.append('action_type', filters.action_type);
    if (filters.limit) params.append('limit', filters.limit);
    
    const response = await axios.get(`http://localhost:8000/api/data/core/?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching core data:', error.response?.data || error.message);
    throw error;
  }
}
```

### Fetching Geo Data

```javascript
async function getGeoData(filters = {}) {
  try {
    // Create query string from filters
    const params = new URLSearchParams();
    if (filters.ap_id) params.append('ap_id', filters.ap_id);
    if (filters.location_geo_type) params.append('location_geo_type', filters.location_geo_type);
    if (filters.limit) params.append('limit', filters.limit);
    
    const response = await axios.get(`http://localhost:8000/api/data/geo/?${params.toString()}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching geo data:', error.response?.data || error.message);
    throw error;
  }
}
```

## Error Handling

Common error scenarios and how to handle them:

### Authentication Errors

- **401 Unauthorized**: Access token expired or invalid
  - Try refreshing the token
  - If refresh fails, redirect to login

- **403 Forbidden**: User doesn't have permission
  - Display message explaining required permissions

### Data Upload Errors

- **400 Bad Request**: Invalid file or data format
  - Check file format and try again
  - Display specific error message from response

- **UNIQUE constraint failed**: Duplicate records
  - Provide option to replace existing records
  - Clearly explain the conflict to the user

### Network/Server Errors

- **500 Internal Server Error**: Backend issue
  - Display friendly error message to user
  - Provide retry option
  
- **Network Error**: Connection issues
  - Check internet connection
  - Implement retry functionality

## Complete Examples

### File Upload Component Example

Here's a simplified version of the file upload functionality used in the Home.js component:

```jsx
import React, { useState } from 'react';
import axios from 'axios';
import {
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Paper,
  Box
} from '@mui/material';

function FileUploader() {
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      
      // Auto-detect file type based on name
      if (selectedFile.name.toLowerCase().includes('core')) {
        setFileType('core');
      } else if (selectedFile.name.toLowerCase().includes('geo')) {
        setFileType('geo');
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      // For geo data, confirm replacement
      if (fileType === 'geo') {
        const confirmUpload = window.confirm(
          'This action might replace existing geographic data records if they have the same identifiers. Continue?'
        );
        if (!confirmUpload) {
          setLoading(false);
          return;
        }
      }
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', fileType);
      
      const tokens = JSON.parse(localStorage.getItem('tokens'));
      if (!tokens?.access) {
        throw new Error('Authentication token not found');
      }
      
      const response = await axios.post('http://localhost:8000/api/data/upload/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${tokens.access}`
        }
      });
      
      setResult(response.data);
    } catch (error) {
      console.error('Upload error:', error);
      setError(error.response?.data?.error || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Paper sx={{ p: 3, mb: 2 }}>
        <Typography variant="h6" gutterBottom>Upload Data File</Typography>
        
        <Box sx={{ mb: 2 }}>
          <input
            accept=".csv"
            style={{ display: 'none' }}
            id="contained-button-file"
            type="file"
            onChange={handleFileChange}
          />
          <label htmlFor="contained-button-file">
            <Button variant="contained" component="span">
              Select File
            </Button>
          </label>
          <Typography variant="body2" sx={{ mt: 1 }}>
            {file ? file.name : 'No file selected'}
          </Typography>
        </Box>
        
        <FormControl fullWidth sx={{ mb: 2 }}>
          <InputLabel>File Type</InputLabel>
          <Select
            value={fileType}
            label="File Type"
            onChange={(e) => setFileType(e.target.value)}
          >
            <MenuItem value="all">All (Auto-detect)</MenuItem>
            <MenuItem value="core">Core Data</MenuItem>
            <MenuItem value="geo">Geo Data</MenuItem>
          </Select>
        </FormControl>
        
        <Button 
          variant="contained"
          color="primary"
          disabled={!file || loading}
          onClick={handleUpload}
        >
          {loading ? 'Uploading...' : 'Upload'}
        </Button>
      </Paper>
      
      {error && (
        <Paper sx={{ p: 3, mb: 2, bgcolor: '#ffebee' }}>
          <Typography color="error">Error: {error}</Typography>
        </Paper>
      )}
      
      {result && (
        <Paper sx={{ p: 3, bgcolor: '#e8f5e9' }}>
          <Typography variant="h6" gutterBottom>Upload Successful</Typography>
          
          {result.core && (
            <Typography variant="body2">
              Core data: {result.core.message}
            </Typography>
          )}
          
          {result.geo && (
            <Typography variant="body2">
              Geo data: {result.geo.message}
            </Typography>
          )}
        </Paper>
      )}
    </Box>
  );
}

export default FileUploader;
```

### Authentication Integration Example

Here's how to integrate the authentication flow in a React application:

```jsx
// Basic Authentication Context setup
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();
const API_URL = 'http://localhost:8000/api/authe/authe';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // Set up axios interceptor for authentication
  useEffect(() => {
    axios.interceptors.request.use(
      (config) => {
        const tokens = JSON.parse(localStorage.getItem('tokens'));
        if (tokens?.access) {
          config.headers.Authorization = `Bearer ${tokens.access}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );
    
    // Check if user is already logged in
    const fetchUser = async () => {
      const tokens = JSON.parse(localStorage.getItem('tokens'));
      if (tokens?.access) {
        try {
          const response = await axios.get(`${API_URL}/me/`);
          setUser(response.data);
        } catch (error) {
          localStorage.removeItem('tokens');
        }
      }
      setLoading(false);
    };
    
    fetchUser();
  }, []);
  
  const login = async (username, password) => {
    const response = await axios.post(`${API_URL}/login/`, { username, password });
    localStorage.setItem('tokens', JSON.stringify(response.data.tokens));
    setUser(response.data.user);
    return response.data.user;
  };
  
  const logout = () => {
    localStorage.removeItem('tokens');
    setUser(null);
  };
  
  const register = async (userData) => {
    // Format data according to API expectations
    const formattedData = {
      username: userData.username,
      email: userData.email,
      password: userData.password,
      first_name: userData.firstName,
      last_name: userData.lastName,
      organization_type: userData.orgType,
      organization_name: userData.orgName
    };
    
    const response = await axios.post(`${API_URL}/register/`, formattedData);
    localStorage.setItem('tokens', JSON.stringify(response.data.tokens));
    setUser(response.data.user);
    return response.data.user;
  };
  
  return (
    <AuthContext.Provider value={{ user, login, logout, register, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
```

## Troubleshooting

If you encounter issues when using the API:

1. **Check authentication**: Make sure tokens are valid and being sent correctly
2. **Verify request format**: Ensure data matches expected format (field names, data types)
3. **Check console for errors**: API errors contain details about what went wrong
4. **Review network tab**: Check actual requests/responses in browser dev tools
5. **Test with Postman**: Use Postman to isolate API vs frontend issues

## API Testing with Postman

For testing the API directly:

1. Login to get an access token:
   - POST http://localhost:8000/api/authe/authe/login/
   - Body (raw JSON): `{"username": "your_username", "password": "your_password"}`
   - Save the access token

2. Upload a file:
   - POST http://localhost:8000/api/data/upload/
   - Headers: Authorization: Bearer {your_access_token}
   - Body (form-data): 
     - Key: file, Value: [select file], Type: File
     - Key: type, Value: core/geo/all, Type: Text

3. Get data:
   - GET http://localhost:8000/api/data/core/ or http://localhost:8000/api/data/geo/
   - Headers: Authorization: Bearer {your_access_token}
   - Optional query parameters: ?ap_id=XXX&limit=100
