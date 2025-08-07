// src/authentication/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);
// Correct API URL to match the backend endpoint
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api/authe/authe';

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

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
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
    initializeAuth();
  }, []);

  const login = async (username, password) => {
    const response = await axios.post(`${API_URL}/login/`, { username, password });
    localStorage.setItem('tokens', JSON.stringify(response.data.tokens));
    setUser(response.data.user);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('tokens');
    setUser(null);
  };

  const register = async (userData) => {
    // Format data according to backend expectations
    const apiData = {
      username: userData.username,
      email: userData.email,
      password: userData.password,
      first_name: userData.firstName,
      last_name: userData.lastName,
      organization_type: userData.orgType,
      organization_name: userData.orgName
    };

    // Send registration request
    const response = await axios.post(`${API_URL}/register/`, apiData);

    // If registration successful and tokens returned, log in the user automatically
    if (response.data.tokens) {
      localStorage.setItem('tokens', JSON.stringify(response.data.tokens));
      setUser(response.data.user);
    }

    return response.data;
  };

  const value = {
    user,
    login,
    logout,
    register,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};