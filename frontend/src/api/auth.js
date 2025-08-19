// frontend/src/api/auth.js
import api from './config';

export const login = (username, password) => {
    return api.post('authe/login/', { username, password });
};

export const register = (userData) => {
    return api.post('authe/register/', userData);
};

export const getUser = () => {
    return api.get('authe/me/');
};