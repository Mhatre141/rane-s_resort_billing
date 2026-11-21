import axios from 'axios';

// Environment-based API URL configuration
// Never hardcode localhost in production: Vercel sets VITE_API_BASE_URL
const rawBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor: Attach JWT token if present
apiClient.interceptors.request.use(
  (config) => {
    const token =
      sessionStorage.getItem('ranes_resort_access_token') ||
      localStorage.getItem('ranes_resort_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Standardize errors and handle session expiry
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear expired credentials
      sessionStorage.removeItem('ranes_resort_access_token');
      localStorage.removeItem('ranes_resort_access_token');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Health check service helper
export const healthService = {
  checkBackendHealth: async () => {
    try {
      const response = await apiClient.get('/health');
      return { success: true, data: response.data };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.detail ||
          error.message ||
          'Cannot connect to backend server',
      };
    }
  },
};

export default apiClient;
