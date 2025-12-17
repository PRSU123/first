import axiosInstance from './axiosInstance';

export const grievanceService = {
  // Create a new grievance (multipart form)
  create: (formData) => {
    console.log('Creating grievance with data:', formData);
    return axiosInstance.post('/api/grievances', formData);
  },

  // Get my grievances
  getMy: () => {
    console.log('Fetching my grievances');
    return axiosInstance.get('/api/grievances/my');
  },

  // Get village grievances (admin/auditor)
  getByVillage: (villageId) => {
    console.log('Fetching village grievances for:', villageId);
    return axiosInstance.get(`/api/grievances/village/${villageId}`);
  },

  // Update grievance status (admin)
  updateStatus: (id, status) => axiosInstance.put(`/api/grievances/${id}/status`, { status }),

  // Reopen grievance (creator only)
  reopen: (id) => axiosInstance.put(`/api/grievances/${id}/reopen`),
};

export default grievanceService;