// frontend/src/api/data.js
import api from './config';

export const uploadData = (file, type) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);
    // Use a relative path without a leading slash.
    return api.post('data/upload/', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
};