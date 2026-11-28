import axios from 'axios';
import { getStoredAccessToken } from '../auth/session-storage';
import { parseApiError } from './api-error';

const DEFAULT_API_URL = 'http://localhost:3000/api';

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Dependency Inversion helper so the Auth store can register a session-expiry
 * callback without creating a circular import with the HTTP client.
 */
export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export const httpClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20_000,
});

httpClient.interceptors.request.use((config) => {
  const hasExplicitAuth = Boolean(config.headers?.Authorization);
  if (!hasExplicitAuth) {
    const token = getStoredAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = parseApiError(error);
    const requestUrl =
      axios.isAxiosError(error) && typeof error.config?.url === 'string'
        ? error.config.url
        : '';

    // Trigger global session cleanup on 401 only when it is not an explicit auth/profile-password check
    const path = apiError.path ?? requestUrl;
    const isAuthOrPasswordCheck =
      path.includes('/auth/login') ||
      path.includes('/auth/register') ||
      path.includes('/auth/2fa/') ||
      path.includes('/users/me');

    if (apiError.statusCode === 401 && !isAuthOrPasswordCheck && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(apiError);
  },
);
