import api from './api';

export const getSession = () => api.get('/auth/me');
export const login = (credentials) => api.post('/auth/login', credentials);
export const logout = () => api.post('/auth/logout');

export const authService = {
  getSession,
  login,
  logout,
};

export default authService;
