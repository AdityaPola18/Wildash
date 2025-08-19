// frontend/src/api/auth.js
import api from './config';

// All paths are now relative without a leading slash.
export const login = (username, password) => {
    return api.post('authe/login/', { username, password });
};

export const register = (username, password) => {
    return api.post('authe/register/', { username, password });
};

export const getUser = () => {
    return api.get('authe/user/');
};