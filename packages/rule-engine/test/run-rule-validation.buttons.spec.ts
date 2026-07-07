import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const buttonsDir = join(__dirname, 'fixtures', 'buttons');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(buttonsDir, name), 'utf-8')) as T;
}

describe('runRuleValidation buttons integration', () => {
  it('merges button findings when classification and layout are present', () => {
    const result = runRuleValidation({
      jobId: 'job-buttons',
      classification: loadJson<ComponentClassificationDataset>('small-button-classification.json'),
      layout: loadJson<LayoutDataset>('small-button-layout.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Buttons')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'buttons.size.below_minimum')).toBe(true);
    expect(result.ruleSetVersion).toContain('buttons/v1');
  });
});
