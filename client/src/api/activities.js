import request from '../utils/request';

export const getActivities = (params) => request.get('/activities', { params });

export const createActivity = (payload) => request.post('/activities', payload);