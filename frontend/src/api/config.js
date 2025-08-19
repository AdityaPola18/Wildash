// frontend/src/api/config.js
import axios from 'axios';

// This line ensures that our base URL for all API requests is correct.
// It will be http://127.0.0.1:8000/api
const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';

const axiosInstance = axios.create({
    baseURL: API_URL,
});

// This interceptor adds the JWT token to every outgoing request if it exists.
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default axiosInstance;