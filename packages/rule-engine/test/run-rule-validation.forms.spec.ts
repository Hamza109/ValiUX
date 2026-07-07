import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const formsDir = join(__dirname, 'fixtures', 'forms');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(formsDir, name), 'utf-8')) as T;
}

describe('runRuleValidation forms integration', () => {
  it('merges form findings when classification is present', () => {
    const result = runRuleValidation({
      jobId: 'job-forms',
      classification: loadJson<ComponentClassificationDataset>('missing-label-classification.json'),
      hierarchy: loadJson<DesignHierarchy>('missing-label-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Forms')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'forms.label.missing')).toBe(true);
    expect(result.ruleSetVersion).toContain('forms/v1');
  });
});
