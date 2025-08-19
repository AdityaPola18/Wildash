import api from './config';

export const authAPI = {
  login: (username, password) =>
    api.post('/api/authe/login/', { username, password }),

  register: (userData) =>
    api.post('/api/authe/register/', userData),

  getMe: () =>
    api.get('/api/authe/me/'),

  refresh: (refreshToken) =>
    api.post('/api/authe/refresh/', { refresh: refreshToken }),
};