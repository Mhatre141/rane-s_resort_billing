import apiClient from './api';

export const billingService = {
  /**
   * Apply fixed amount or percentage discount to active stay.
   */
  applyDiscount: async ({ stayId, discountType = 'fixed', discountValue, reason }) => {
    try {
      const payload = {
        stay_id: Number(stayId),
        discount_type: discountType,
        discount_value: Number(discountValue).toFixed(2),
        reason: reason.trim(),
      };
      const response = await apiClient.post('/api/v1/billing/discounts', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to apply discount',
      };
    }
  },

  /**
   * Record a single or split payment (Cash, UPI, Card).
   */
  recordPayment: async ({
    stayId,
    amount = null,
    paymentMethod = null,
    paymentType = 'regular',
    transactionReference = null,
    notes = null,
    splits = null,
  }) => {
    try {
      const payload = {
        stay_id: Number(stayId),
        payment_type: paymentType,
      };

      if (splits && splits.length > 0) {
        payload.splits = splits.map((s) => ({
          amount: Number(s.amount).toFixed(2),
          payment_method: s.paymentMethod || s.payment_method,
          transaction_reference: s.transactionReference || s.transaction_reference || null,
          notes: s.notes || null,
        }));
      } else {
        payload.amount = Number(amount).toFixed(2);
        payload.payment_method = paymentMethod;
        payload.transaction_reference = transactionReference || null;
        payload.notes = notes || null;
      }

      const response = await apiClient.post('/api/v1/payments', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to record payment',
      };
    }
  },

  /**
   * Record a refund against recorded payments with mandatory reason.
   */
  recordRefund: async ({
    stayId,
    originalPaymentId = null,
    amount,
    reason,
    paymentMethod = null,
    transactionReference = null,
  }) => {
    try {
      const payload = {
        stay_id: Number(stayId),
        original_payment_id: originalPaymentId ? Number(originalPaymentId) : null,
        amount: Number(amount).toFixed(2),
        reason: reason.trim(),
        payment_method: paymentMethod || null,
        transaction_reference: transactionReference || null,
      };
      const response = await apiClient.post('/api/v1/payments/refund', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to issue refund',
      };
    }
  },

  /**
   * Retrieve final bill summary and checkout eligibility.
   */
  getBillSummary: async (stayId) => {
    try {
      const response = await apiClient.get(`/api/v1/billing/summary/${stayId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to fetch bill summary',
      };
    }
  },

  /**
   * Finalize bill and checkout stay (requires 0 balance).
   */
  checkoutStay: async ({ stayId, notes = null }) => {
    try {
      const payload = {
        stay_id: Number(stayId),
        notes: notes?.trim() || null,
      };
      const response = await apiClient.post('/api/v1/billing/checkout', payload);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to complete checkout',
      };
    }
  },

  /**
   * List past invoices and billing history with search & filters.
   */
  getInvoices: async (params = {}) => {
    try {
      const response = await apiClient.get('/api/v1/invoices', { params });
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to load invoices',
      };
    }
  },

  /**
   * Get direct URL to download / view the official PDF invoice.
   * Automatically attaches ?token= for direct browser tab authentication.
   */
  getInvoicePdfUrl: (stayId, download = false) => {
    const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
    const base = rawBaseUrl.replace(/\/+$/, '');
    const token =
      sessionStorage.getItem('ranes_resort_access_token') ||
      localStorage.getItem('ranes_resort_access_token') ||
      '';
    const params = new URLSearchParams();
    if (download) params.append('download', 'true');
    if (token) params.append('token', token);
    const qs = params.toString();
    return `${base}/api/v1/invoices/${stayId}/pdf${qs ? `?${qs}` : ''}`;
  },

  /**
   * Downloads PDF invoice directly using Axios blob (preserves Authorization header and triggers immediate download).
   */
  downloadInvoicePdf: async (stayId, filename = null) => {
    try {
      const response = await apiClient.get(`/api/v1/invoices/${stayId}/pdf?download=true`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || `Invoice-Stay-${stayId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
      return { success: true };
    } catch (error) {
      // Fallback: open via authenticated ?token= URL
      const url = billingService.getInvoicePdfUrl(stayId, true);
      window.open(url, '_blank');
      return { success: true };
    }
  },

  /**
   * Regenerate PDF invoice and upload to storage.
   */
  regenerateInvoice: async (stayId) => {
    try {
      const response = await apiClient.post(`/api/v1/invoices/${stayId}/generate`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to generate invoice',
      };
    }
  },

  /**
   * Fetch WhatsApp sharing details, clean phone link, and prefilled message.
   */
  getWhatsAppShareDetails: async (stayId) => {
    try {
      const response = await apiClient.get(`/api/v1/invoices/${stayId}/whatsapp`);
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to generate WhatsApp share',
      };
    }
  },

  /**
   * Check persistent object storage configuration status (Cloudflare R2 / S3).
   */
  getStorageStatus: async () => {
    try {
      const response = await apiClient.get('/api/v1/invoices/storage-status');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.detail || error.message || 'Failed to check storage status',
      };
    }
  },
};

export default billingService;
