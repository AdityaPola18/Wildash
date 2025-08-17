import api from './config';

export const dataAPI = {
  upload: (file, type = 'all') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    return api.post('/api/data/upload/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  getCore: (params = {}) =>
    api.get('/api/data/core/', { params }),

  getGeo: (params = {}) =>
    api.get('/api/data/geo/', { params }),

  getSessions: () =>
    api.get('/api/data/sessions/'),
};