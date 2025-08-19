// frontend/src/api/index.js
import api from './config';
import * as authAPI from './auth';
import * as dataFunctions from './data';

const dataAPI = {
    ...dataFunctions
};

export {
    api,
    authAPI,
    dataAPI,
}