import axiosInstance from './axiosInstance';

export const healthService = {
  // Trigger SOS
  triggerSos: (emergencyType, location, description) =>
    axiosInstance.post(
      `/api/health/sos?emergencyType=${encodeURIComponent(emergencyType)}&location=${encodeURIComponent(location)}&description=${encodeURIComponent(description)}`
    ),

  // Get all village emergencies
  getVillageEmergencies: (villageId) =>
    axiosInstance.get(`/api/health/sos/village/${villageId}`),

  // Get active (unresolved) emergencies
  getActiveEmergencies: (villageId) =>
    axiosInstance.get(`/api/health/sos/village/${villageId}/active`),

  // Resolve an alert (admin only)
  resolveAlert: (id) =>
    axiosInstance.put(`/api/health/sos/${id}/resolve`),
};

export default healthService;
