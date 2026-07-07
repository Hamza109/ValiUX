import { fetchFigmaMe } from './figma-api.client';
import { FigmaAuthError, FigmaApiError } from './figma-connector.interface';

describe('fetchFigmaMe', () => {
  const baseUrl = 'https://api.figma.com';

  it('returns user on valid token', async () => {
    const fetchFn = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ id: 'fig-user-1', email: 'a@figma.com' }),
    });

    const result = await fetchFigmaMe('valid-token', { baseUrl, fetchFn });
    expect(result.id).toBe('fig-user-1');
    expect(fetchFn).toHaveBeenCalledWith(
      'https://api.figma.com/v1/me',
      expect.objectContaining({
        headers: expect.objectContaining({ 'X-Figma-Token': 'valid-token' }),
      }),
    );
  });

  it('throws FigmaAuthError on 401/403', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    await expect(fetchFigmaMe('bad', { baseUrl, fetchFn })).rejects.toBeInstanceOf(FigmaAuthError);
  });

  it('retries on 503 then succeeds', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ id: 'fig-user-2' }),
      });

    const result = await fetchFigmaMe('token', {
      baseUrl,
      fetchFn,
      retryDelayMs: 1,
    });
    expect(result.id).toBe('fig-user-2');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('throws FigmaApiError after retry exhaustion on 5xx', async () => {
    const fetchFn = jest.fn().mockResolvedValue({ ok: false, status: 502, json: async () => ({}) });
    await expect(
      fetchFigmaMe('token', { baseUrl, fetchFn, maxRetries: 1, retryDelayMs: 1 }),
    ).rejects.toBeInstanceOf(FigmaApiError);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('throws FigmaApiError on network failure after retries', async () => {
    const fetchFn = jest.fn().mockRejectedValue(new Error('timeout'));
    await expect(
      fetchFigmaMe('token', { baseUrl, fetchFn, maxRetries: 0 }),
    ).rejects.toBeInstanceOf(FigmaApiError);
  });
});
