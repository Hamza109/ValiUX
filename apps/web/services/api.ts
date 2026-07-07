import axios, { AxiosError } from 'axios';
import type { ApiErrorEnvelope, ApiSuccessEnvelope } from '@ux-validator/shared-types';
import { clearSession, getAccessToken } from '@/lib/auth-storage';
import { FIGMA_ERROR_CODES } from '@/lib/figma-messages';

const baseURL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/v1';

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorEnvelope>) => {
    const status = error.response?.status;
    const isLogoutRequest = error.config?.url?.includes('/auth/logout');

    // 403: authenticated but not authorized — preserve session (distinct from 401)
    if (status === 403) {
      return Promise.reject(error);
    }

    if (
      status === 401 &&
      typeof window !== 'undefined' &&
      !isLogoutRequest
    ) {
      const errorCode = error.response?.data?.error?.code;

      if (errorCode === FIGMA_ERROR_CODES.AUTH_FAILED) {
        return Promise.reject(error);
      }

      if (errorCode === 'UNAUTHORIZED' || errorCode === undefined) {
        clearSession();
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login?reason=auth_required';
        }
      }
    }
    return Promise.reject(error);
  },
);

export function isForbiddenError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 403;
}

export function unwrap<T>(response: { data: ApiSuccessEnvelope<T> }): T {
  return response.data.data;
}

export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
    return error.response?.data?.error?.message ?? fallback;
  }
  return fallback;
}
