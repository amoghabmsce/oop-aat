const getApiBase = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  if (!envUrl) return '/api';
  return envUrl.replace(/\/$/, '');
};

export const API_BASE = getApiBase();

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(data?.error?.message || response.statusText || 'API request failed');
    error.status = response.status;
    error.code = data?.error?.code;
    error.field = data?.error?.field;
    throw error;
  }

  return data;
}

export const getHealth = () => apiRequest('/health');
