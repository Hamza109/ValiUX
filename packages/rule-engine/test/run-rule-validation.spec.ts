import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';
import { RULE_VALIDATION_NO_DATASETS } from '../src/types/rule-error.codes';

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('runRuleValidation', () => {
  it('returns non-empty findings for violation fixture', () => {
    const result = runRuleValidation({
      jobId: 'job-1',
      typography: loadFixture('body-too-small.json'),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.length).toBeGreaterThan(0);
    }
  });

  it('returns empty findings for clean fixture', () => {
    const result = runRuleValidation({
      jobId: 'job-2',
      typography: loadFixture('clean-typography-scale.json'),
    });

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'typography/v1,accessibility/v1,visual-hierarchy/v1,content/v1',
    });
  });

  it('returns error when no datasets provided', () => {
    const result = runRuleValidation({
      jobId: 'job-3',
    });

    expect(result).toEqual({
      success: false,
      errorCode: RULE_VALIDATION_NO_DATASETS,
      errorMessage: expect.any(String),
    });
  });

  it('never throws on invalid input', () => {
    expect(() => runRuleValidation({ jobId: 'job-4' })).not.toThrow();
  });
});
