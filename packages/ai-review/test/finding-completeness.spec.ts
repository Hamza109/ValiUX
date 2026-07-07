import type { AiFinding } from '../src/types/ai-finding.types';
import {
  filterCompleteFindings,
  validateAiFindingCompleteness,
} from '../src/parse/finding-completeness';
import { sortAiFindingsBySignificance } from '../src/sort/significance-sort';

function completeFinding(overrides: Partial<AiFinding> = {}): AiFinding {
  return {
    id: 'ai-test-1',
    source: 'ai_review',
    category: 'Visual Hierarchy',
    severity: 'medium',
    title: 'Heading emphasis issue',
    description: 'Primary heading does not stand out from body text in the section.',
    recommendation: 'Increase heading size and weight to establish clearer hierarchy.',
    reason: 'Typography sample shows similar sizes between heading and body entries.',
    impact: 'Users may miss the primary message when scanning the screen.',
    ...overrides,
  };
}

describe('validateAiFindingCompleteness', () => {
  it('accepts findings with all required fields', () => {
    expect(validateAiFindingCompleteness(completeFinding())).toEqual({
      valid: true,
      missingFields: [],
    });
  });

  it('flags missing and short fields', () => {
    const result = validateAiFindingCompleteness(
      completeFinding({ recommendation: 'short', reason: '', impact: 'tiny' }),
    );

    expect(result.valid).toBe(false);
    expect(result.missingFields).toEqual(
      expect.arrayContaining(['recommendation', 'reason', 'impact']),
    );
  });
});

describe('sortAiFindingsBySignificance', () => {
  it('orders by severity then confidence', () => {
    const sorted = sortAiFindingsBySignificance([
      completeFinding({ id: 'low', severity: 'low', confidence: 'high' }),
      completeFinding({ id: 'critical', severity: 'critical', confidence: 'low' }),
      completeFinding({ id: 'high', severity: 'high', confidence: 'medium' }),
    ]);

    expect(sorted.map((finding) => finding.id)).toEqual(['critical', 'high', 'low']);
  });
});

describe('filterCompleteFindings', () => {
  it('removes incomplete findings', () => {
    const filtered = filterCompleteFindings([
      completeFinding(),
      completeFinding({ id: 'incomplete', recommendation: 'too short' }),
    ]);

    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('ai-test-1');
  });
});
