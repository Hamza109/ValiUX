import { AI_REVIEW_CONFIG_LOAD_FAILED } from '../types/ai-error.codes';
import type { AiReviewFailure } from '../types/ai-review-result.types';

export type AiReviewProviderName = 'mock' | 'gemini' | 'openai';

export interface AiReviewConfig {
  provider: AiReviewProviderName;
  apiKey?: string;
  model: string;
  apiBaseUrl?: string;
  timeoutMs: number;
  nonBlocking: boolean;
  maxRetries: number;
  strictCompleteness: boolean;
}

const DEFAULT_MODELS: Record<Exclude<AiReviewProviderName, 'mock'>, string> = {
  gemini: 'gemini-2.0-flash',
  openai: 'gpt-4o-mini',
};

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) {
    return fallback;
  }

  return value === 'true' || value === '1';
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function isSupportedProvider(value: string): value is AiReviewProviderName {
  return value === 'mock' || value === 'gemini' || value === 'openai';
}

export function loadAiReviewConfig(
  env: NodeJS.ProcessEnv = process.env,
): AiReviewConfig | AiReviewFailure {
  const providerRaw = env.AI_REVIEW_PROVIDER ?? 'mock';
  if (!isSupportedProvider(providerRaw)) {
    return {
      success: false,
      errorCode: AI_REVIEW_CONFIG_LOAD_FAILED,
      errorMessage: `Unsupported AI_REVIEW_PROVIDER value: ${providerRaw}`,
    };
  }

  const defaultModel =
    providerRaw === 'mock' ? DEFAULT_MODELS.gemini : DEFAULT_MODELS[providerRaw];

  return {
    provider: providerRaw,
    apiKey: env.AI_REVIEW_API_KEY,
    model: env.AI_REVIEW_MODEL ?? defaultModel,
    apiBaseUrl: env.AI_REVIEW_API_BASE_URL,
    timeoutMs: parsePositiveInt(env.AI_REVIEW_TIMEOUT_MS, 30_000),
    nonBlocking: parseBoolean(env.AI_REVIEW_NON_BLOCKING, true),
    maxRetries: parsePositiveInt(env.AI_REVIEW_MAX_RETRIES, 1),
    strictCompleteness: parseBoolean(env.AI_REVIEW_STRICT_COMPLETENESS, true),
  };
}
