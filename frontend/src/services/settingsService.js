import apiClient from './api';

export const settingsService = {
  /**
   * Fetch primary resort settings (name, address, tax rate, contact).
   */
  getSettings: async () => {
    try {
      const response = await apiClient.get('/api/v1/settings');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch settings',
      };
    }
  },

  /**
   * Update primary resort settings and tax configuration.
   */
  updateSettings: async (settingsData) => {
    try {
      const response = await apiClient.put('/api/v1/settings', settingsData);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to update settings',
      };
    }
  },
};

export default settingsService;

