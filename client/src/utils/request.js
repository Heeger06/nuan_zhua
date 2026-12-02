import axios from 'axios';
import { ElMessage } from 'element-plus/es/components/message/index';

import { TOKEN_KEY, USER_KEY } from '../constants/auth';

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000
});

const createBusinessError = (payload) => {
  const error = new Error(payload?.message || 'Request failed');
  error.code = payload?.code;
  error.data = payload?.data;
  return error;
};

const clearAuthAndRedirect = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  if (window.location.pathname !== '/login') {
    window.location.assign('/login');
  }
};

request.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

request.interceptors.response.use(
  (response) => {
    const payload = response.data;

    if (!payload || typeof payload.code === 'undefined') {
      return payload;
    }

    if (payload.code === 40101) {
      clearAuthAndRedirect();
      ElMessage.error(payload.message || '\u767b\u5f55\u5df2\u5931\u6548\uff0c\u8bf7\u91cd\u65b0\u767b\u5f55');
      return Promise.reject(createBusinessError(payload));
    }

    if (payload.code !== 200) {
      ElMessage.error(payload.message || '\u8bf7\u6c42\u5931\u8d25');
      return Promise.reject(createBusinessError(payload));
    }

    return payload;
  },
  (error) => {
    const status = error.response?.status;
    const payload = error.response?.data;
    const isUnauthorized = status === 401 || payload?.code === 40101;

    if (isUnauthorized) {
      clearAuthAndRedirect();
    }

    ElMessage.error(
      payload?.message
      || (status ? `\u8bf7\u6c42\u5931\u8d25\uff08${status}\uff09` : '\u7f51\u7edc\u5f02\u5e38\uff0c\u8bf7\u7a0d\u540e\u91cd\u8bd5')
    );

    return Promise.reject(error);
  }
);

export default request;