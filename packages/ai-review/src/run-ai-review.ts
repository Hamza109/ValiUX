import { loadAiReviewConfig } from './config/load-ai-review-config';
import { buildAiReviewPrompt } from './prompt/prompt-builder';
import {
  deduplicateAgainstRuleFindings,
  parseProviderResponse,
} from './parse/response-parser';
import { filterCompleteFindings } from './parse/finding-completeness';
import { sortAiFindingsBySignificance } from './sort/significance-sort';
import { resolveProvider } from './provider/resolve-provider';
import {
  AI_REVIEW_PARSE_FAILED,
  AI_REVIEW_PROVIDER_ERROR,
  AI_REVIEW_PROVIDER_UNAVAILABLE,
  AI_REVIEW_TIMEOUT,
} from './types/ai-error.codes';
import type { AiReviewInput } from './types/ai-review-input.types';
import type { AiReviewResult } from './types/ai-review-result.types';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.message === AI_REVIEW_TIMEOUT;
}

export async function runAiReview(input: AiReviewInput): Promise<AiReviewResult> {
  const configResult = input.config ?? loadAiReviewConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  let provider;
  try {
    provider = resolveProvider(config);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'AI review provider is unavailable';

    if (config.nonBlocking) {
      return { success: true, findings: [] };
    }

    return {
      success: false,
      errorCode: AI_REVIEW_PROVIDER_UNAVAILABLE,
      errorMessage: message,
    };
  }

  const prompt = buildAiReviewPrompt({
    jobId: input.jobId,
    extraction: input.extraction,
    classification: input.classification,
    ruleFindings: input.ruleFindings,
  });

  let lastError: Error | undefined;
  const attempts = config.maxRetries + 1;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await provider.complete(
        {
          systemPrompt: prompt.systemPrompt,
          userPrompt: prompt.userPrompt,
          responseFormat: 'json',
        },
        { timeoutMs: config.timeoutMs },
      );

      const parsed = parseProviderResponse(response.rawText, input.jobId, {
        strictCompleteness: config.strictCompleteness,
      });
      const deduped = deduplicateAgainstRuleFindings(parsed, input.ruleFindings);
      const beforeCount = deduped.length;
      const complete = filterCompleteFindings(deduped);
      if (beforeCount > complete.length && config.strictCompleteness) {
        // Completeness filter drops findings missing US-032 required fields.
      }
      const findings = sortAiFindingsBySignificance(complete);
      return { success: true, findings };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('AI review provider failed');

      if (isTimeoutError(error) && attempt < attempts - 1) {
        await sleep(250 * (attempt + 1));
        continue;
      }

      break;
    }
  }

  if (config.nonBlocking) {
    return { success: true, findings: [] };
  }

  if (lastError && isTimeoutError(lastError)) {
    return {
      success: false,
      errorCode: AI_REVIEW_TIMEOUT,
      errorMessage: 'AI review provider timed out',
    };
  }

  if (lastError?.message.includes('JSON')) {
    return {
      success: false,
      errorCode: AI_REVIEW_PARSE_FAILED,
      errorMessage: lastError.message,
    };
  }

  return {
    success: false,
    errorCode: AI_REVIEW_PROVIDER_ERROR,
    errorMessage: lastError?.message ?? 'AI review provider failed',
  };
}
