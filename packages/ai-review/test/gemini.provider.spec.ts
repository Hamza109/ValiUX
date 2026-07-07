import { loadAiReviewConfig } from '../src/config/load-ai-review-config';
import { createGeminiProvider } from '../src/provider/gemini.provider';
import { resolveProvider } from '../src/provider/resolve-provider';
import { AI_REVIEW_PROVIDER_UNAVAILABLE } from '../src/types/ai-error.codes';

describe('loadAiReviewConfig', () => {
  it('defaults gemini model when provider is gemini', () => {
    const config = loadAiReviewConfig({
      AI_REVIEW_PROVIDER: 'gemini',
      AI_REVIEW_API_KEY: 'test-key',
    });

    expect('success' in config).toBe(false);
    if ('success' in config) {
      return;
    }

    expect(config.provider).toBe('gemini');
    expect(config.model).toBe('gemini-2.0-flash');
  });
});

describe('createGeminiProvider', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('calls Gemini generateContent and returns JSON text', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '{"findings":[]}' }],
            },
          },
        ],
      }),
    });

    const provider = createGeminiProvider({
      apiKey: 'test-key',
      model: 'gemini-2.0-flash',
    });

    const response = await provider.complete(
      {
        systemPrompt: 'system',
        userPrompt: 'user',
        responseFormat: 'json',
      },
      { timeoutMs: 5_000 },
    );

    expect(response.rawText).toBe('{"findings":[]}');
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'),
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('responseMimeType'),
      }),
    );
  });
});

describe('resolveProvider', () => {
  it('selects gemini adapter when configured', () => {
    const provider = resolveProvider({
      provider: 'gemini',
      apiKey: 'test-key',
      model: 'gemini-2.0-flash',
      timeoutMs: 30_000,
      nonBlocking: true,
      maxRetries: 1,
      strictCompleteness: true,
    });

    expect(provider.name).toBe('gemini');
  });

  it('throws when gemini is selected without an API key', () => {
    expect(() =>
      resolveProvider({
        provider: 'gemini',
        model: 'gemini-2.0-flash',
        timeoutMs: 30_000,
        nonBlocking: true,
        maxRetries: 1,
        strictCompleteness: true,
      }),
    ).toThrow(AI_REVIEW_PROVIDER_UNAVAILABLE);
  });
});
