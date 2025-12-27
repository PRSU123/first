import axiosInstance from './axiosInstance';

export const notificationService = {
  getAll: () => axiosInstance.get('/api/notifications'),
  getUnreadCount: () => axiosInstance.get('/api/notifications/unread-count'),
  markAsRead: (id) => axiosInstance.put(`/api/notifications/${id}/read`),
  markAllAsRead: () => axiosInstance.put('/api/notifications/read-all'),
  deleteOne: (id) => axiosInstance.delete(`/api/notifications/${id}`),
  clearAll: () => axiosInstance.delete('/api/notifications/clear'),
};

export default notificationService;
