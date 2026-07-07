import type { AiReviewConfig } from '../config/load-ai-review-config';
import { createGeminiProvider } from './gemini.provider';
import { mockProvider } from './mock.provider';
import { createOpenAiCompatibleProvider } from './openai-compatible.provider';
import { AI_REVIEW_PROVIDER_UNAVAILABLE } from '../types/ai-error.codes';
import type { AiProviderAdapter } from './ai-provider.adapter';

export function resolveProvider(config: AiReviewConfig): AiProviderAdapter {
  if (config.provider === 'mock') {
    return mockProvider;
  }

  if (!config.apiKey) {
    throw new Error(AI_REVIEW_PROVIDER_UNAVAILABLE);
  }

  if (config.provider === 'gemini') {
    return createGeminiProvider({
      apiKey: config.apiKey,
      model: config.model,
      baseUrl: config.apiBaseUrl,
    });
  }

  return createOpenAiCompatibleProvider({
    apiKey: config.apiKey,
    model: config.model,
    baseUrl: config.apiBaseUrl,
  });
}
