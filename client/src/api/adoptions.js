import request from '../utils/request';

export const createAdoption = (payload) => request.post('/adoptions', payload);

export const getAdoptions = (params) => request.get('/adoptions', { params });

export const auditAdoption = (id, payload) => request.patch(`/adoptions/${id}/audit`, payload);

export const updateAdoptionFollowUp = (id, payload) => request.patch(`/adoptions/${id}/follow-up`, payload);