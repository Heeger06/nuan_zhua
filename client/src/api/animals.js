import request from '../utils/request';

export const getAnimals = (params) => request.get('/animals', { params });

export const getAnimalDetail = (id) => request.get(`/animals/${id}`);
export const reportAnimal = (payload) => request.post('/animals/report', payload);

export const auditAnimal = (id, payload) => request.patch(`/animals/${id}/audit`, payload);
export const releaseAnimal = (id) => request.patch(`/animals/${id}/release`);