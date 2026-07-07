export {
  AI_REVIEW_CONFIG_LOAD_FAILED,
  AI_REVIEW_PARSE_FAILED,
  AI_REVIEW_PROVIDER_ERROR,
  AI_REVIEW_PROVIDER_UNAVAILABLE,
  AI_REVIEW_TIMEOUT,
} from './types/ai-error.codes';

export {
  AI_REVIEW_DIMENSIONS,
  AI_REVIEW_DIMENSION_LABELS,
  isAiReviewDimension,
} from './types/ai-dimension.types';
export type { AiReviewDimension } from './types/ai-dimension.types';

export type {
  AiFinding,
  AiFindingConfidence,
  AiFindingSeverity,
} from './types/ai-finding.types';

export type { AiReviewExtraction, AiReviewInput } from './types/ai-review-input.types';
export type { AiReviewFailure, AiReviewResult, AiReviewSuccess } from './types/ai-review-result.types';

export { loadAiReviewConfig } from './config/load-ai-review-config';
export type { AiReviewConfig, AiReviewProviderName } from './config/load-ai-review-config';

export { buildAiReviewPrompt } from './prompt/prompt-builder';
export { summarizeExtraction } from './prompt/extraction-summary';
export { summarizeRuleFindings } from './prompt/rule-findings-summary';
export { ANTI_HALLUCINATION_INSTRUCTIONS } from './prompt/anti-hallucination';

export type { AiProviderAdapter, AiProviderRequest, AiProviderResponse } from './provider/ai-provider.adapter';
export { createMockProvider, mockProvider } from './provider/mock.provider';
export { createGeminiProvider } from './provider/gemini.provider';
export { createOpenAiCompatibleProvider } from './provider/openai-compatible.provider';
export { resolveProvider } from './provider/resolve-provider';

export { deduplicateAgainstRuleFindings, parseProviderResponse } from './parse/response-parser';
export { sortAiFindingsBySignificance } from './sort/significance-sort';
export { validateAiFindingCompleteness, filterCompleteFindings } from './parse/finding-completeness';
export type { AiFindingCompletenessResult } from './parse/finding-completeness';

export { runAiReview } from './run-ai-review';
