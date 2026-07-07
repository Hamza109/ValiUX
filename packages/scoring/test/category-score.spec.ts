import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RuleFinding } from '@ux-validator/rule-engine';
import type { AiFinding } from '@ux-validator/ai-review';
import { computeScores, SCORE_TYPES, dedupFindings } from '../src/index';

function ruleFinding(overrides: Partial<RuleFinding> = {}): RuleFinding {
  return {
    id: 'rule-1',
    source: 'rule_engine',
    category: 'Accessibility',
    severity: 'critical',
    title: 'Contrast below minimum',
    description: 'Text contrast does not meet WCAG AA requirements for body copy.',
    reason: 'Measured contrast ratio is below the configured threshold.',
    recommendation: 'Increase text/background contrast to at least 4.5:1.',
    impact: 'Low-vision users may be unable to read the content.',
    ruleId: 'accessibility.contrast.below_wcag_aa',
    ruleSetVersion: 'accessibility/v1',
    componentRef: { nodeId: '100:1', name: 'Body' },
    ...overrides,
  };
}

function aiFinding(overrides: Partial<AiFinding> = {}): AiFinding {
  return {
    id: 'ai-1',
    source: 'ai_review',
    category: 'Content Clarity',
    severity: 'high',
    title: 'Placeholder-like copy detected',
    description: 'Production screen includes placeholder-like text in a primary label area.',
    recommendation: 'Replace placeholder copy with task-specific language.',
    reason: 'Typography entries include lorem-style strings in visible labels.',
    impact: 'Users may not understand what action the screen supports.',
    dimension: 'content_clarity',
    nodeId: '100:2',
    ...overrides,
  };
}

describe('computeScores', () => {
  it('returns six integer scores between 0 and 100', () => {
    const result = computeScores({
      jobId: 'job-score-1',
      ruleFindings: [ruleFinding()],
      aiFindings: [aiFinding()],
    });

    expect(result.success).toBe(true);
    expect(SCORE_TYPES).toHaveLength(6);
    for (const type of SCORE_TYPES) {
      const value = result.scores[type];
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(100);
    }
  });

  it('returns perfect scores when no findings exist', () => {
    const result = computeScores({ jobId: 'job-score-2' });
    for (const type of SCORE_TYPES) {
      expect(result.scores[type]).toBe(100);
    }
  });

  it('lowers accessibility more than content for accessibility-only rules', () => {
    const result = computeScores({
      jobId: 'job-score-3',
      ruleFindings: [ruleFinding()],
      aiFindings: [],
    });

    expect(result.scores.accessibility).toBeLessThan(result.scores.content);
  });

  it('maps AI content findings to the content score bucket', () => {
    const result = computeScores({
      jobId: 'job-score-4',
      ruleFindings: [],
      aiFindings: [aiFinding({ dimension: 'content_clarity', severity: 'high' })],
    });

    expect(result.scores.content).toBeLessThan(100);
    expect(result.scores.accessibility).toBe(100);
  });

  it('dedupFindings keeps rule and non-overlapping AI findings', () => {
    const mapped = dedupFindings(
      [
        ruleFinding({
          category: 'UX Heuristics',
          ruleId: 'heuristics.recognition.icon_only_cluster',
          componentRef: { nodeId: '100:1', name: 'Toolbar' },
        }),
      ],
      [
        aiFinding({
          dimension: 'discoverability',
          nodeId: '100:1',
        }),
        aiFinding({
          id: 'ai-2',
          dimension: 'content_clarity',
          nodeId: '200:2',
        }),
      ],
    );

    expect(mapped).toHaveLength(3);
    expect(mapped.some((entry) => entry.source === 'rule_engine')).toBe(true);
    expect(mapped.filter((entry) => entry.scoreType === 'content')).toHaveLength(1);
  });
});
