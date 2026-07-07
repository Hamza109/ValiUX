import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const consistencyDir = join(__dirname, 'fixtures', 'consistency');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(consistencyDir, name), 'utf-8')) as T;
}

describe('runRuleValidation consistency integration', () => {
  it('merges consistency findings when variables and classification are present', () => {
    const result = runRuleValidation({
      jobId: 'job-consistency',
      classification: loadJson<ComponentClassificationDataset>('token-mismatch-classification.json'),
      variablesComponents: loadJson<VariablesComponentsDataset>('token-mismatch-variables.json'),
      typography: {
        fileId: 'file-consistency',
        rootNodeId: '800:1000',
        hierarchyRootNodeId: '800:1000',
        entries: [],
        extractedAt: '2026-07-06T00:00:00.000Z',
      },
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Consistency')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'consistency.variable.token_mismatch')).toBe(
      true,
    );
    expect(result.ruleSetVersion).toContain('consistency/v1');
  });
});
