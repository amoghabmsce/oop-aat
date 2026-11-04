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
  signInWithGoogle: async (signupProfile = {}) => {
    const params = new URLSearchParams();
    if (signupProfile.department) {
      params.set('department', signupProfile.department);
    }
    if (signupProfile.yearOfStudy) {
      params.set('yearOfStudy', signupProfile.yearOfStudy);
    }
    if (signupProfile.returnTo) {
      params.set('returnTo', signupProfile.returnTo);
    }
    const query = params.size ? `?${params.toString()}` : '';
    const result = await request(`/auth/google${query}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!result?.authUrl) {
      const error = new Error('Unable to start Google sign-in.');
      error.code = 'AUTH_SERVER_ERROR';
      throw error;
    }
    window.location.assign(result.authUrl);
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
