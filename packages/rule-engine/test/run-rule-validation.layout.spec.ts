import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('runRuleValidation layout integration', () => {
  it('returns layout findings when only layout provided', () => {
    const result = runRuleValidation({
      jobId: 'job-1',
      layout: loadFixture('sibling-misalignment.json'),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.some((f) => f.category === 'Layout')).toBe(true);
    }
  });

  it('returns both layout and spacing findings from same dataset', () => {
    const result = runRuleValidation({
      jobId: 'job-2',
      layout: loadFixture('sibling-spacing-mismatch.json'),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.some((f) => f.category === 'Spacing')).toBe(true);
      expect(result.ruleSetVersion).toContain('layout/v1');
      expect(result.ruleSetVersion).toContain('spacing/v1');
    }
  });
});
