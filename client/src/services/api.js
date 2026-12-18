import axios from 'axios';
import { TOKEN_STORAGE_KEY } from '../utils/auth';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
};

const isInternalApiRequest = (config) => {
  const url = config?.url || '';
  if (!url) {
    return true;
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('//')) {
    if (API_BASE_URL.startsWith('/')) {
      return (
        typeof window !== 'undefined' &&
        Boolean(window.location?.origin) &&
        url.startsWith(`${window.location.origin}${API_BASE_URL}`)
      );
    }
    return url.startsWith(API_BASE_URL);
  }
  return true;
};

// Attach Bearer token only to requests directed at the configured JeevanSetu API
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined' && isInternalApiRequest(config)) {
      const token = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 session expiry safely without conflating 403 Forbidden or login failures
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthCredentialEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthCredentialEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

/**
 * Extract a user-safe message from Axios network or API error responses.
 */
export const getApiErrorMessage = (
  error,
  fallback = 'Unable to complete request. Please try again.'
) => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }

  if (error?.code === 'ECONNABORTED') {
    return 'Request timed out. Please check your connection and try again.';
  }

  if (error?.request && !error?.response) {
    return 'Unable to reach the JeevanSetu server. Please ensure the backend service is running.';
  }

  return error?.message || fallback;
};

/**
 * Basic connectivity helper for GET /api/health.
 */
export const checkApiHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
