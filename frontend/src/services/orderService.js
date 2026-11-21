import apiClient from './api';

export const orderService = {
  /**
   * Submit a new food order with multiple items and snapshot prices for an active stay.
   */
  createOrder: async ({ stayId, items, notes = null }) => {
    try {
      const formattedItems = items.map((item) => ({
        menu_item_id: item.menu_item_id || item.menuItemId || null,
        item_name: item.item_name || item.name || item.itemName || null,
        unit_price: item.unit_price !== undefined ? item.unit_price : item.price,
        quantity: Number(item.quantity) || 1,
      }));

      const payload = {
        stay_id: Number(stayId),
        notes: notes?.trim() || null,
        items: formattedItems,
      };

      const response = await apiClient.post('/api/v1/orders', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to submit food order',
      };
    }
  },

  /**
   * Fetch all orders and items for a stay.
   */
  getOrdersForStay: async (stayId) => {
    try {
      const response = await apiClient.get('/api/v1/orders', {
        params: { stay_id: stayId },
      });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch orders',
      };
    }
  },

  /**
   * Cancel an order item with mandatory audit reason.
   */
  cancelOrderItem: async (itemId, cancellationReason) => {
    try {
      const response = await apiClient.post(`/api/v1/orders/items/${itemId}/cancel`, {
        cancellation_reason: cancellationReason.trim(),
      });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to cancel order item',
      };
    }
  },
};

export default orderService;

