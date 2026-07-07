import {
  fetchFigmaFrameImages,
  fetchFigmaFrameImagesWithFallback,
  fetchFigmaFileNodes,
  resolveImageUrl,
  resolveNodeEntry,
} from './figma-api.client';
import { FigmaApiError, FigmaAuthError, FigmaRateLimitError } from './figma-connector.interface';

describe('resolveNodeEntry', () => {
  it('matches colon and hyphen node id keys', () => {
    const nodes = {
      '1:1634': { document: { id: '1:1634', name: 'Dashboard', type: 'FRAME' } },
    };

    expect(resolveNodeEntry(nodes, '1:1634')?.document.name).toBe('Dashboard');
    expect(resolveNodeEntry(nodes, '1-1634')?.document.name).toBe('Dashboard');
  });
});

describe('fetchFigmaFileNodes', () => {
  const baseUrl = 'https://api.figma.com';

  it('requests shallow node depth for lightweight verification', async () => {
    const fetchFn = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        nodes: {
          '1:1634': { document: { id: '1:1634', name: 'Dashboard', type: 'FRAME' } },
        },
      }),
    });

    await fetchFigmaFileNodes('token', '2UGelmrjnvNJ5kEhkym9WE', ['1:1634'], {
      baseUrl,
      fetchFn,
      depth: 1,
    });

    expect(fetchFn).toHaveBeenCalledWith(
      'https://api.figma.com/v1/files/2UGelmrjnvNJ5kEhkym9WE/nodes?ids=1:1634&depth=1',
      expect.any(Object),
    );
  });

  it('throws FigmaRateLimitError immediately on 429 without retry', async () => {
    const fetchFn = jest.fn().mockResolvedValue({
      ok: false,
      status: 429,
      headers: { get: () => '1' },
      json: async () => ({}),
    });

    await expect(
      fetchFigmaFileNodes('token', 'abc123', ['1:2'], {
        baseUrl,
        fetchFn,
        retryDelayMs: 1,
      }),
    ).rejects.toMatchObject({ name: 'FigmaRateLimitError' });

    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('resolveImageUrl', () => {
  it('matches colon and hyphen node id keys', () => {
    const images = {
      '1:1634': 'https://preview.example/dashboard.png',
    };

    expect(resolveImageUrl(images, '1:1634')).toBe('https://preview.example/dashboard.png');
    expect(resolveImageUrl(images, '1-1634')).toBe('https://preview.example/dashboard.png');
  });
});

describe('fetchFigmaFrameImages', () => {
  const baseUrl = 'https://api.figma.com';

  it('requests images without encoding node id colons', async () => {
    const fetchFn = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        err: null,
        images: { '1:1634': 'https://preview.example/dashboard.png' },
      }),
    });

    const result = await fetchFigmaFrameImages('token', 'abc123', ['1:1634'], {
      baseUrl,
      fetchFn,
    });

    expect(fetchFn).toHaveBeenCalledWith(
      'https://api.figma.com/v1/images/abc123?ids=1:1634&format=png&scale=1',
      expect.any(Object),
    );
    expect(result.get('1:1634')).toBe('https://preview.example/dashboard.png');
  });

  it('retries when Figma returns err in the payload', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ err: 'Render timeout', images: {} }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          err: null,
          images: { '1:2': 'https://preview.example/1-2.png' },
        }),
      });

    const result = await fetchFigmaFrameImages('token', 'abc123', ['1:2'], {
      baseUrl,
      fetchFn,
      retryDelayMs: 1,
    });

    expect(fetchFn).toHaveBeenCalledTimes(2);
    expect(result.get('1:2')).toBe('https://preview.example/1-2.png');
  });
});

describe('fetchFigmaFrameImagesWithFallback', () => {
  const baseUrl = 'https://api.figma.com';

  it('falls back to a lower scale when the first render returns null', async () => {
    const fetchFn = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ err: null, images: { '1:1634': null } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          err: null,
          images: { '1:1634': 'https://preview.example/dashboard-small.png' },
        }),
      });

    const result = await fetchFigmaFrameImagesWithFallback(
      'token',
      '2UGelmrjnvNJ5kEhkym9WE',
      ['1:1634'],
      { baseUrl, fetchFn },
    );

    expect(fetchFn).toHaveBeenNthCalledWith(
      1,
      'https://api.figma.com/v1/images/2UGelmrjnvNJ5kEhkym9WE?ids=1:1634&format=png&scale=1',
      expect.any(Object),
    );
    expect(fetchFn).toHaveBeenNthCalledWith(
      2,
      'https://api.figma.com/v1/images/2UGelmrjnvNJ5kEhkym9WE?ids=1:1634&format=png&scale=0.5',
      expect.any(Object),
    );
    expect(result.get('1:1634')).toBe('https://preview.example/dashboard-small.png');
  });

  it('throws auth errors instead of swallowing them', async () => {
    const fetchFn = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({}),
    });

    await expect(
      fetchFigmaFrameImagesWithFallback('token', 'abc123', ['1:2'], {
        baseUrl,
        fetchFn,
        maxRetries: 0,
      }),
    ).rejects.toBeInstanceOf(FigmaAuthError);
  });
});

describe('figma fetch timeouts', () => {
  const baseUrl = 'https://api.figma.com';

  it('fails fast when Figma does not respond within requestTimeoutMs', async () => {
    const fetchFn = jest.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const error = new Error('The operation was aborted');
            error.name = 'AbortError';
            reject(error);
          });
        }),
    ) as typeof fetch;

    await expect(
      fetchFigmaFileNodes('token', 'abc123', ['1:2'], {
        baseUrl,
        fetchFn,
        maxRetries: 0,
        requestTimeoutMs: 50,
        depth: 1,
      }),
    ).rejects.toBeInstanceOf(FigmaApiError);
  }, 10_000);
});
