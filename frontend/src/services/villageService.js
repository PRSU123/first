import axiosInstance from './axiosInstance';

export const villageService = {
  // Get all villages (public — used in register dropdown)
  getAll: () => axiosInstance.get('/api/villages'),

  // Create a new village (PANCHAYAT_ADMIN only)
  create: (name, district, state, block, pincode) => {
    const params = new URLSearchParams();
    params.append('name', name);
    params.append('district', district);
    params.append('state', state);
    if (block) params.append('block', block);
    if (pincode) params.append('pincode', pincode);
    return axiosInstance.post(`/api/villages?${params.toString()}`);
  },
};

export default villageService;
