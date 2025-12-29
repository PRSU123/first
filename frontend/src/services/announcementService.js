import axiosInstance from './axiosInstance';

export const announcementService = {
  create: (data) => axiosInstance.post('/api/announcements', data),
  getByVillage: (villageId) => axiosInstance.get(`/api/announcements/village/${villageId}`),
};

export default announcementService;
