const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/**
 * Custom fetch wrapper with credentials (for httpOnly cookies)
 */
async function request(endpoint, options = {}) {
  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
      credentials: 'include', // Includes httpOnly cookies
    });
  } catch (netErr) {
    const error = new Error('Cannot connect to the server on port 5000. Is the backend running?');
    error.code = 'AUTH_SERVER_UNREACHABLE';
    error.status = 0;
    throw error;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const isProxyOrGatewayError = [500, 502, 503, 504].includes(response.status) && !data?.error;
    const error = new Error(
      isProxyOrGatewayError
        ? 'Cannot reach the backend server. Please verify port 5000 is running.'
        : data?.error?.message || 'Request failed'
    );
    error.status = response.status;
    error.code = isProxyOrGatewayError ? 'AUTH_SERVER_UNREACHABLE' : data?.error?.code;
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

  checkUsernameAvailability: (u, name = '') => {
    const params = new URLSearchParams({ u: String(u || '') });
    if (name && String(name).trim()) params.set('name', String(name).trim());
    return request(`/auth/username-available?${params.toString()}`, {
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
    if (signupProfile.username) {
      params.set('username', signupProfile.username);
    }
    if (signupProfile.returnTo) {
      params.set('returnTo', signupProfile.returnTo);
    }
    if (signupProfile.rememberMe !== undefined && signupProfile.rememberMe !== null) {
      params.set('rememberMe', String(Boolean(signupProfile.rememberMe)));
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
