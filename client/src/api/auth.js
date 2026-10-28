const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Custom fetch wrapper with credentials (for httpOnly cookies)
 */
async function request(endpoint, options = {}) {
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', // Includes httpOnly cookies
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data?.error?.message || 'Request failed');
    error.status = response.status;
    error.code = data?.error?.code;
    error.details = data?.error;
    throw error;
  }

  return data;
}

export const authApi = {
  /**
   * Register a new user
   */
  register: (userData) => {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  /**
   * Login user
   */
  login: (credentials) => {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },

  /**
   * Refresh token
   */
  refreshToken: () => {
    return request('/auth/refresh', {
      method: 'POST',
    });
  },

  /**
   * Logout user
   */
  logout: () => {
    return request('/auth/logout', {
      method: 'POST',
    });
  },

  /**
   * Get current user profile
   */
  getMe: () => {
    return request('/auth/me', {
      method: 'GET',
    });
  },

  /**
   * Get current user (contract alias)
   */
  getCurrentUser: () => {
    return request('/auth/me', {
      method: 'GET',
    });
  },

  /**
   * Initiate Google OAuth flow with PKCE
   */
  signInWithGoogle: async () => {
    // Navigate directly to backend endpoint which generates state, PKCE challenge, and redirects to Google
    window.location.href = `${API_URL}/auth/google`;
  },

  /**
   * Complete Google OAuth callback exchange
   */
  handleGoogleCallback: (code, state) => {
    const params = new URLSearchParams({ code, state });
    return request(`/auth/google/callback?${params.toString()}`, {
      method: 'GET',
    });
  },

  /**
   * Role check tests
   */
  checkRole: (role) => {
    return request(`/auth/role/${role}`, {
      method: 'GET',
    });
  },
};
