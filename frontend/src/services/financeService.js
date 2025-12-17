import axiosInstance from './axiosInstance';

export const financeService = {
  // Budget
  allocateBudget: (fiscalYear, totalAmount) => {
    console.log('Allocating budget:', fiscalYear, totalAmount);
    return axiosInstance.post(`/api/finance/budget?fiscalYear=${fiscalYear}&totalAmount=${totalAmount}`);
  },

  getVillageBudget: (villageId, fiscalYear) => {
    console.log('Fetching budget for village:', villageId);
    return axiosInstance.get(`/api/finance/budget/village/${villageId}?fiscalYear=${fiscalYear}`);
  },

  // Create a new project (PANCHAYAT_ADMIN)
  createProject: (formData) => axiosInstance.post('/api/finance/projects', formData),

  getVillageProjects: (villageId) =>
    axiosInstance.get(`/api/finance/projects/village/${villageId}`),

  updateProjectStatus: (projectId, status, spentAmount) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (spentAmount !== undefined && spentAmount !== null) params.append('spentAmount', spentAmount);
    return axiosInstance.put(`/api/finance/projects/${projectId}/status?${params.toString()}`);
  },
};

export default financeService;