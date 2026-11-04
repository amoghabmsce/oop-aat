/**
 * Base API Client
 * Wraps browser fetch with credentials, JSON handling, and base URL defaults.
 */
const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl) return '/api';
  if (
    typeof window !== 'undefined' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    try {
      const parsed = new URL(envUrl);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        parsed.hostname = window.location.hostname;
        return parsed.toString().replace(/\/$/, '');
      }
    } catch {
      return '/api';
    }
  }
  return envUrl;
};

export const API_BASE = getApiBase().replace(/\/$/, '');

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  const response = await fetch(url, {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
    credentials: 'include', // Transmits httpOnly cookies with requests
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(
      data?.error?.message || response.statusText || 'API Request failed'
    );
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const getHealth = () => apiRequest('/health');
