import axiosInstance from './axiosInstance';

export const agritechService = {
  // Mandi Prices
  getMandiPrices: () => axiosInstance.get('/api/agritech/mandi-prices'),

  // Soil Health Cards
  uploadSoilCard: (formData) => axiosInstance.post('/api/agritech/soil-cards', formData),

  getMySoilCards: () => axiosInstance.get('/api/agritech/soil-cards/my'),

  // Equipment Marketplace
  addEquipment: (formData) => axiosInstance.post('/api/agritech/equipments', formData),

  getVillageEquipments: (villageId) =>
    axiosInstance.get(`/api/agritech/equipments/village/${villageId}`),

  getAllVillageEquipments: (villageId) =>
    axiosInstance.get(`/api/agritech/equipments/village/${villageId}/all`),

  toggleAvailability: (id) =>
    axiosInstance.put(`/api/agritech/equipments/${id}/toggle-availability`),

  bookEquipment: (id, hours, minutes) =>
    axiosInstance.post(`/api/agritech/equipments/${id}/book?hours=${hours}&minutes=${minutes}`),

  // Booking History
  getMyBookings: () => axiosInstance.get('/api/agritech/bookings/my'),
  getOwnerBookingLog: () => axiosInstance.get('/api/agritech/bookings/owner'),
};

export default agritechService;
