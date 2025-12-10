import axiosInstance from './axiosInstance';

export const authService = {
  register: (data) => axiosInstance.post('/api/auth/register', data),
  login: (data) => axiosInstance.post('/api/auth/login', data),
  refreshToken: (refreshToken) => axiosInstance.post('/api/auth/refresh-token', { refreshToken }),
  logout: () => axiosInstance.post('/api/auth/logout'),
};

export default authService;
