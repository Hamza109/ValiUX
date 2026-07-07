import { AI_REVIEW_DIMENSIONS } from '../src/types/ai-dimension.types';
import { runAiReview } from '../src/run-ai-review';
import { loadRichExtraction, loadSparseExtraction } from './fixture-helpers';

describe('runAiReview', () => {
  const mockConfig = {
    provider: 'mock' as const,
    model: 'mock-model',
    timeoutMs: 5_000,
    nonBlocking: true,
    maxRetries: 0,
    strictCompleteness: true,
  };

  it('returns findings for all ten BRD dimensions with mock provider', async () => {
    const result = await runAiReview({
      jobId: 'job-ai-1',
      extraction: loadRichExtraction(),
      ruleFindings: [],
      config: mockConfig,
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.length).toBe(10);
    expect(result.findings.every((finding) => finding.source === 'ai_review')).toBe(true);
    expect(
      result.findings.every(
        (finding) =>
          finding.recommendation &&
          finding.reason &&
          finding.impact &&
          finding.recommendation.length >= 10,
      ),
    ).toBe(true);

    const severities = result.findings.map((finding) => finding.severity);
    const sorted = [...severities].sort((left, right) => {
      const rank = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
      return rank[left] - rank[right];
    });
    expect(severities).toEqual(sorted);

    for (const dimension of AI_REVIEW_DIMENSIONS) {
      expect(result.findings.some((finding) => finding.dimension === dimension)).toBe(true);
    }
  });

  it('returns low-confidence findings for sparse extraction fixtures', async () => {
    const result = await runAiReview({
      jobId: 'job-ai-sparse',
      extraction: loadSparseExtraction(),
      ruleFindings: [],
      config: mockConfig,
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.length).toBeGreaterThan(0);
    expect(result.findings.every((finding) => finding.confidence === 'low')).toBe(true);
    expect(
      result.findings.some((finding) => finding.description.toLowerCase().includes('sparse')),
    ).toBe(true);
  });

  it('degrades gracefully when gemini provider is selected without an API key', async () => {
    const result = await runAiReview({
      jobId: 'job-ai-missing-key',
      extraction: loadRichExtraction(),
      ruleFindings: [],
      config: {
        ...mockConfig,
        provider: 'gemini',
        nonBlocking: true,
      },
    });

    expect(result).toEqual({ success: true, findings: [] });
  });
});
