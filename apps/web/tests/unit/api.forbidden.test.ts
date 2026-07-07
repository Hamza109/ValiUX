import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios, { type AxiosError } from 'axios';
import type { ApiErrorEnvelope } from '@ux-validator/shared-types';

const mockClearSession = vi.fn();
const mockGetAccessToken = vi.fn(() => 'test-token');

vi.mock('@/lib/auth-storage', () => ({
  clearSession: (...args: unknown[]) => mockClearSession(...args),
  getAccessToken: (...args: unknown[]) => mockGetAccessToken(...args),
}));

describe('api forbidden interceptor', () => {
  let responseErrorHandler: (error: AxiosError<ApiErrorEnvelope>) => Promise<never>;

  beforeEach(async () => {
    vi.resetModules();
    mockClearSession.mockClear();
    mockGetAccessToken.mockReturnValue('test-token');

    vi.doMock('axios', () => {
      const instance = {
        interceptors: {
          request: { use: vi.fn() },
          response: {
            use: vi.fn((_onFulfilled: unknown, onRejected: typeof responseErrorHandler) => {
              responseErrorHandler = onRejected;
            }),
          },
        },
        get: vi.fn(),
        post: vi.fn(),
      };
      return {
        default: {
          create: vi.fn(() => instance),
          isAxiosError: (error: unknown) =>
            Boolean(error && typeof error === 'object' && 'isAxiosError' in error),
        },
      };
    });

    await import('@/services/api');
  });

  it('does not clear session on 403 responses', async () => {
    const error = {
      isAxiosError: true,
      response: { status: 403, data: { error: { code: 'FORBIDDEN', message: 'denied' } } },
      config: { url: '/validations/other-job' },
    } as AxiosError<ApiErrorEnvelope>;

    await expect(responseErrorHandler(error)).rejects.toBe(error);
    expect(mockClearSession).not.toHaveBeenCalled();
  });

  it('clears session on 401 responses', async () => {
    const error = {
      isAxiosError: true,
      response: { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'auth' } } },
      config: { url: '/auth/me' },
    } as AxiosError<ApiErrorEnvelope>;

    await expect(responseErrorHandler(error)).rejects.toBe(error);
    expect(mockClearSession).toHaveBeenCalled();
  });
});
