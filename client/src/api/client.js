/**
 * Base API Client
 * Wraps browser fetch with credentials, JSON handling, and base URL defaults.
 */
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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
