import {
  AI_REVIEW_DIMENSION_LABELS,
  AI_REVIEW_DIMENSIONS,
  type AiReviewDimension,
} from '../types/ai-dimension.types';
import type { AiProviderAdapter, AiProviderRequest, AiProviderResponse } from './ai-provider.adapter';

interface MockProviderOptions {
  sparse?: boolean;
}

function buildMockFinding(
  jobId: string,
  dimension: AiReviewDimension,
  sparse: boolean,
): Record<string, unknown> {
  const label = AI_REVIEW_DIMENSION_LABELS[dimension];
  const confidence = sparse ? 'low' : 'medium';

  return {
    dimension,
    severity: sparse ? 'low' : 'medium',
    title: sparse
      ? `${label}: limited evidence available`
      : `${label}: opportunity to improve`,
    description: sparse
      ? `Evidence for ${label.toLowerCase()} is sparse in the extracted design data. Further review is recommended before drawing firm conclusions.`
      : `The design shows areas where ${label.toLowerCase()} could be strengthened based on extracted structure and rule-engine context.`,
    recommendation: sparse
      ? 'Validate this dimension with designers and user testing before making major changes.'
      : `Review ${label.toLowerCase()} patterns against product goals and iterate on the highest-impact issues first.`,
    reason: sparse
      ? 'Insufficient labeled content, hierarchy depth, or classification coverage to support a definitive assessment.'
      : 'Grounded review of extraction summaries and rule findings suggests room for improvement.',
    impact: sparse
      ? 'Acting on uncertain AI guidance may mis-prioritize fixes.'
      : 'Addressing this dimension can improve comprehension and task success.',
    confidence,
  };
}

export function createMockProvider(options: MockProviderOptions = {}): AiProviderAdapter {
  let lastJobId = 'job-mock';

  return {
    name: 'mock',
    async complete(request: AiProviderRequest): Promise<AiProviderResponse> {
      const jobMatch = request.userPrompt.match(/jobId:\s*([^\n]+)/);
      if (jobMatch?.[1]) {
        lastJobId = jobMatch[1].trim();
      }

      const sparse = options.sparse ?? request.userPrompt.includes('SPARSE_DATA: true');
      const findings = AI_REVIEW_DIMENSIONS.map((dimension) =>
        buildMockFinding(lastJobId, dimension, sparse),
      );

      return {
        rawText: JSON.stringify({ findings }),
      };
    },
  };
}

export const mockProvider = createMockProvider();
