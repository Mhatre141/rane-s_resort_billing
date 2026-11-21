import apiClient from './api';

export const roomStayService = {
  /**
   * Fetch all resort rooms with occupancy status.
   */
  getRooms: async (activeOnly = true) => {
    try {
      const response = await apiClient.get('/api/v1/rooms', {
        params: { active_only: activeOnly },
      });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch rooms',
      };
    }
  },

  /**
   * Fetch active running stay & bill for a room.
   */
  getActiveStayForRoom: async (roomId) => {
    try {
      const response = await apiClient.get(`/api/v1/stays/active/${roomId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch active stay',
      };
    }
  },

  /**
   * Check-in guest and start a new stay for a room.
   */
  createStay: async (stayData) => {
    try {
      const payload = {
        room_id: Number(stayData.room_id || stayData.roomId),
        guest_name: stayData.guest_name || stayData.guestName,
        mobile_number: stayData.mobile_number || stayData.mobile,
        email: stayData.email || null,
        number_of_guests: Number(stayData.number_of_guests || stayData.guestCount || 1),
        package_description: stayData.package_description || 'Standard Stay Package',
        package_amount: Number(stayData.package_amount || stayData.packageAmount || 0).toFixed(2),
        advance_payment: Number(stayData.advance_payment || stayData.advancePayment || 0).toFixed(2),
        notes: stayData.notes?.trim() || null,
      };

      const response = await apiClient.post('/api/v1/stays', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to create stay',
      };
    }
  },
};

export default roomStayService;

