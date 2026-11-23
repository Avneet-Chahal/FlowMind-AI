import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import config from '@/config';

const apiClient: AxiosInstance = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function getStoredToken(): string | null {
  return (
    localStorage.getItem('flowmind_token') ||
    sessionStorage.getItem('flowmind_token')
  );
}

function clearStoredAuth() {
  localStorage.removeItem('flowmind_token');
  sessionStorage.removeItem('flowmind_token');
}

// Request interceptor — attach JWT
apiClient.interceptors.request.use(
  (reqConfig: InternalAxiosRequestConfig) => {
    const token = getStoredToken();
    if (token && reqConfig.headers) {
      reqConfig.headers.Authorization = `Bearer ${token}`;
    }
    return reqConfig;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle 401 globally
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearStoredAuth();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export const aiClient: AxiosInstance = axios.create({
  baseURL: config.aiServiceUrl,
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json',
  },
});

aiClient.interceptors.request.use(
  (reqConfig: InternalAxiosRequestConfig) => {
    const token = getStoredToken();
    if (token && reqConfig.headers) {
      reqConfig.headers.Authorization = `Bearer ${token}`;
    }
    return reqConfig;
  },
  (error) => Promise.reject(error),
);

export default apiClient;
