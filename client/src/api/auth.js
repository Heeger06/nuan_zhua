import request from '../utils/request';

export const register = (payload) => request.post('/auth/register', payload);

export const login = (payload) => request.post('/auth/login', payload);

export const getCurrentUser = () => request.get('/auth/me');