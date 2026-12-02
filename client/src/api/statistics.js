import request from '../utils/request';

export const getStatistics = () => request.get('/statistics');