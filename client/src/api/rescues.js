import request from '../utils/request';

export const getRescues = (animalId) => request.get(`/rescues/${animalId}`);

export const createRescue = (payload) => request.post('/rescues', payload);