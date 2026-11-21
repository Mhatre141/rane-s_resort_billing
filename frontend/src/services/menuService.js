import apiClient from './api';

export const menuService = {
  /**
   * Fetch all menu categories. Auto-seeds default categories if DB is empty.
   */
  getCategories: async () => {
    try {
      const response = await apiClient.get('/api/v1/menu/categories');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch categories',
      };
    }
  },

  /**
   * Fetch menu items with optional category filtering and search.
   */
  getItems: async ({ categoryId = null, availableOnly = false, search = '' } = {}) => {
    try {
      const params = {};
      if (categoryId) params.category_id = categoryId;
      if (availableOnly) params.available_only = true;
      if (search && search.trim()) params.search = search.trim();

      const response = await apiClient.get('/api/v1/menu/items', { params });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch menu items',
      };
    }
  },

  /**
   * Create a new menu item.
   */
  createItem: async (itemData) => {
    try {
      const response = await apiClient.post('/api/v1/menu/items', {
        name: itemData.name.trim(),
        category_id: Number(itemData.category_id),
        current_price: Number(itemData.price || itemData.current_price).toFixed(2),
        description: itemData.description?.trim() || null,
        is_available: itemData.is_available !== undefined ? itemData.is_available : true,
      });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to create menu item',
      };
    }
  },

  /**
   * Update an existing menu item.
   */
  updateItem: async (itemId, itemData) => {
    try {
      const payload = {};
      if (itemData.name) payload.name = itemData.name.trim();
      if (itemData.category_id) payload.category_id = Number(itemData.category_id);
      if (itemData.price !== undefined || itemData.current_price !== undefined) {
        payload.current_price = Number(itemData.price || itemData.current_price).toFixed(2);
      }
      if (itemData.description !== undefined) payload.description = itemData.description?.trim() || null;
      if (itemData.is_available !== undefined) payload.is_available = itemData.is_available;

      const response = await apiClient.put(`/api/v1/menu/items/${itemId}`, payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to update menu item',
      };
    }
  },

  /**
   * Safe-delete a menu item:
   * Permanently deletes if no order history; deactivates if historical transactions exist.
   */
  deleteItem: async (itemId) => {
    try {
      const response = await apiClient.delete(`/api/v1/menu/items/${itemId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to delete menu item',
      };
    }
  },

  /**
   * Toggle menu item availability on/off.
   */
  toggleAvailability: async (itemId) => {
    try {
      const response = await apiClient.patch(`/api/v1/menu/items/${itemId}/toggle-availability`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to toggle availability',
      };
    }
  },
};

export default menuService;

