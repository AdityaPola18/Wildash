// frontend/src/contexts/AuthContext.js
import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// --- THIS IS THE CRITICAL LINE THAT MUST BE CORRECT ---
// We import 'authAPI' from the central '/api' index file,
// which is responsible for assembling and exporting it.
// The path should be '../api', NOT '../api/auth'.
import { authAPI } from '../api';

const AuthContext = createContext();

export const useAuth = () => {
    return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const logout = useCallback(() => {
        setUser(null);
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        navigate('/login');
    }, [navigate]);

    const checkAuth = useCallback(async () => {
        const token = localStorage.getItem('access_token');
        if (token) {
            try {
                // This call will work because 'authAPI' is now a valid object.
                const res = await authAPI.getUser();
                setUser(res.data);
            } catch (error) {
                console.error("Authentication check failed", error);
                logout();
            }
        }
        setLoading(false);
    }, [logout]);

    useEffect(() => {
        checkAuth();
    }, [checkAuth]);

    const login = async (username, password) => {
        // This call will also work now.
        const res = await authAPI.login(username, password);
        localStorage.setItem('access_token', res.data.access);
        localStorage.setItem('refresh_token', res.data.refresh);
        await checkAuth();
        navigate('/');
    };

    const register = async (username, password) => {
        // This call will also work now.
        await authAPI.register(username, password);
        await login(username, password);
    };

    const contextData = {
        user,
        loading,
        login,
        register,
        logout,
    };

    return (
        <AuthContext.Provider value={contextData}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;