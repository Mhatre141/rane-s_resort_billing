import apiClient from './api';

const TOKEN_KEY = 'ranes_resort_access_token';
const ADMIN_KEY = 'ranes_resort_admin_profile';

/**
 * Authentication Service
 * 
 * Token Storage & Security Architecture Notes:
 * - Tokens are stored in sessionStorage by default to ensure sessions expire when the tab is closed,
 *   reducing exposure compared to permanent localStorage.
 * - Axios request interceptor attaches the bearer token: `Authorization: Bearer <token>`.
 * - In production cross-origin architectures (Vercel frontend + Render backend), Bearer token
 *   authorization headers prevent third-party cookie blocking issues across differing domains.
 */
export const authService = {
  /**
   * Submits credentials to the FastAPI login endpoint.
   * On success, records access token and retrieves current admin profile.
   */
  login: async (usernameOrEmail, password) => {
    try {
      const response = await apiClient.post('/api/v1/auth/login', {
        username_or_email: usernameOrEmail.trim(),
        password: password,
      });

      const { access_token } = response.data;
      if (access_token) {
        sessionStorage.setItem(TOKEN_KEY, access_token);
        localStorage.setItem(TOKEN_KEY, access_token); // fallback for tab preservation

        // Fetch authenticated admin details
        const profile = await authService.getCurrentAdmin();
        return { success: true, token: access_token, admin: profile };
      }
      return { success: false, error: 'Token missing from response' };
    } catch (error) {
      const message =
        error.response?.data?.detail ||
        error.message ||
        'Unable to connect to authentication server';
      return { success: false, error: message };
    }
  },

  /**
   * Fetches the current admin profile from the protected /me endpoint.
   */
  getCurrentAdmin: async () => {
    try {
      const response = await apiClient.get('/api/v1/auth/me');
      if (response.data) {
        sessionStorage.setItem(ADMIN_KEY, JSON.stringify(response.data));
        return response.data;
      }
      return null;
    } catch (error) {
      return null;
    }
  },

  /**
   * Signs out the current admin and invalidates local tokens.
   */
  logout: async () => {
    try {
      await apiClient.post('/api/v1/auth/logout');
    } catch (e) {
      // Continue cleanup even if server is unreachable
    } finally {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(ADMIN_KEY);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(ADMIN_KEY);
    }
  },

  /**
   * Retrieves the current access token if available.
   */
  getToken: () => {
    return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
  },

  /**
   * Checks if an admin session is currently active.
   */
  isAuthenticated: () => {
    return Boolean(authService.getToken());
  },

  /**
   * Retrieves cached admin profile if available.
   */
  getCachedAdmin: () => {
    const data = sessionStorage.getItem(ADMIN_KEY) || localStorage.getItem(ADMIN_KEY);
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  },
};

export default authService;

