import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

function loadColorFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as TypographyDataset;
}

function loadLayoutFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

function loadClassificationFixture(name: string): ComponentClassificationDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as ComponentClassificationDataset;
}

describe('runRuleValidation accessibility integration', () => {
  it('merges accessibility findings with other categories', () => {
    const result = runRuleValidation({
      jobId: 'job-a11y',
      typography: loadTypographyFixture('small-body-text.json'),
      colors: loadColorFixture('low-contrast-accessibility.json'),
      layout: loadLayoutFixture('small-touch-target-layout.json'),
      classification: loadClassificationFixture('small-touch-target-classification.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Typography')).toBe(true);
    expect(result.findings.some((f) => f.category === 'Colors')).toBe(true);
    expect(result.findings.some((f) => f.category === 'Accessibility')).toBe(true);
    expect(result.ruleSetVersion).toContain('accessibility/v1');
  });
});
