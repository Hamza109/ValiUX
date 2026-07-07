import { describe, it, expect } from 'vitest';
import axios, { AxiosError } from 'axios';
import type { ApiErrorEnvelope } from '@ux-validator/shared-types';
import {
  FIGMA_CONNECT_AUTH_FAILED_MESSAGE,
  FIGMA_CONNECT_FALLBACK_MESSAGE,
  FIGMA_ERROR_CODES,
  getFigmaErrorMessage,
} from '@/lib/figma-messages';

describe('getFigmaErrorMessage', () => {
  it('prefers API fallback message over mapped code text', () => {
    expect(
      getFigmaErrorMessage(
        FIGMA_ERROR_CODES.AUTH_FAILED,
        'Your Figma token could not access this file. Reconnect in Settings and try again.',
      ),
    ).toBe('Your Figma token could not access this file. Reconnect in Settings and try again.');
  });

  it('maps FIGMA_API_ERROR when no fallback is provided', () => {
    expect(getFigmaErrorMessage(FIGMA_ERROR_CODES.API_ERROR)).toMatch(/temporarily unavailable/i);
  });

  it('maps FIGMA_RATE_LIMITED when no fallback is provided', () => {
    expect(getFigmaErrorMessage(FIGMA_ERROR_CODES.RATE_LIMITED)).toMatch(/rate limit/i);
  });

  it('returns connect auth copy for FIGMA_AUTH_FAILED without fallback', () => {
    expect(getFigmaErrorMessage(FIGMA_ERROR_CODES.AUTH_FAILED)).toBe(
      FIGMA_CONNECT_AUTH_FAILED_MESSAGE,
    );
  });

  it('returns connect fallback for unknown codes', () => {
    expect(getFigmaErrorMessage(undefined)).toBe(FIGMA_CONNECT_FALLBACK_MESSAGE);
  });
});

describe('getFigmaConnectErrorMessage via hook helper pattern', () => {
  function getConnectErrorMessage(error: unknown): string {
    if (axios.isAxiosError<ApiErrorEnvelope>(error)) {
      if (error.code === 'ECONNABORTED') {
        return 'Figma verification timed out. You may be rate-limited — wait a minute and try again.';
      }
      if (!error.response) {
        return 'Unable to reach the server. Check your connection and try again.';
      }
      return getFigmaErrorMessage(
        error.response.data?.error?.code,
        error.response.data?.error?.message,
      );
    }
    return FIGMA_CONNECT_FALLBACK_MESSAGE;
  }

  it('maps request timeouts to a rate-limit hint', () => {
    const error = new AxiosError('timeout', 'ECONNABORTED');
    expect(getConnectErrorMessage(error)).toMatch(/timed out/i);
  });

  it('maps network failures without a response body', () => {
    const error = new AxiosError('network');
    expect(getConnectErrorMessage(error)).toMatch(/unable to reach the server/i);
  });
});
