import { defineStore } from 'pinia';

import { getCurrentUser, login as loginApi, register as registerApi } from '../api/auth';
import { TOKEN_KEY, USER_KEY } from '../constants/auth';

const readStoredUser = () => {
  const value = localStorage.getItem(USER_KEY);

  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: readStoredUser()
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token),
    role: (state) => state.user?.role || '',
    displayName: (state) => state.user?.nickname || state.user?.username || ''
  },
  actions: {
    setAuth({ token, user }) {
      this.token = token;
      this.user = user;
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    setUser(user) {
      this.user = user;

      if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    },
    async login(credentials) {
      const response = await loginApi(credentials);
      this.setAuth(response.data);
      return response.data;
    },
    async register(payload) {
      const response = await registerApi(payload);
      return response.data;
    },
    async fetchCurrentUser() {
      if (!this.token) {
        return null;
      }

      const response = await getCurrentUser();
      this.setUser(response.data);
      return response.data;
    },
    logout() {
      this.clearAuth();
    },
    clearAuth() {
      this.token = '';
      this.user = null;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }
});