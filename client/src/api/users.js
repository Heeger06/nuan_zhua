import request from '../utils/request';

export const updateUserRole = (id, role) => request.patch(`/users/${id}/role`, { role });