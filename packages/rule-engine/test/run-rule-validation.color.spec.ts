import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';
import { RULE_VALIDATION_NO_DATASETS } from '../src/types/rule-error.codes';

function loadColorFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as TypographyDataset;
}

describe('runRuleValidation color integration', () => {
  it('returns color findings when only colors dataset provided', () => {
    const result = runRuleValidation({
      jobId: 'job-1',
      colors: loadColorFixture('low-contrast-pair.json'),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.some((f) => f.category === 'Colors')).toBe(true);
      expect(result.ruleSetVersion).toBe('color/v1,accessibility/v1');
    }
  });

  it('merges typography and color findings', () => {
    const result = runRuleValidation({
      jobId: 'job-2',
      typography: loadTypographyFixture('body-too-small.json'),
      colors: loadColorFixture('low-contrast-pair.json'),
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.some((f) => f.category === 'Typography')).toBe(true);
      expect(result.findings.some((f) => f.category === 'Colors')).toBe(true);
      expect(result.ruleSetVersion).toBe(
        'typography/v1,color/v1,accessibility/v1,visual-hierarchy/v1,content/v1',
      );
    }
  });

  it('returns error when no datasets provided', () => {
    const result = runRuleValidation({ jobId: 'job-3' });

    expect(result).toEqual({
      success: false,
      errorCode: RULE_VALIDATION_NO_DATASETS,
      errorMessage: expect.any(String),
    });
  });
});
