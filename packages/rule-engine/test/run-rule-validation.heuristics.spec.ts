import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const heuristicsDir = join(__dirname, 'fixtures', 'heuristics');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(heuristicsDir, name), 'utf-8')) as T;
}

describe('runRuleValidation heuristics integration', () => {
  it('merges heuristic findings when classification is present', () => {
    const result = runRuleValidation({
      jobId: 'job-heuristics',
      classification: loadJson<ComponentClassificationDataset>('modal-no-exit-classification.json'),
      hierarchy: loadJson<DesignHierarchy>('modal-no-exit-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'UX Heuristics')).toBe(true);
    expect(
      result.findings.some((f) => f.ruleId === 'heuristics.user_control.exit_affordance_missing'),
    ).toBe(true);
    expect(result.ruleSetVersion).toContain('heuristics/v1');
  });

  it('uses heuristics ruleIds distinct from consistency and navigation categories', () => {
    const result = runRuleValidation({
      jobId: 'job-heuristics-boundary',
      classification: loadJson<ComponentClassificationDataset>(
        'affordance-mismatch-classification.json',
      ),
      colors: loadJson('affordance-mismatch-colors.json'),
      typography: {
        fileId: 'file-heuristics',
        rootNodeId: '900:1000',
        hierarchyRootNodeId: '900:1000',
        entries: [],
        extractedAt: '2026-07-06T00:00:00.000Z',
      } satisfies TypographyDataset,
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    const heuristicFindings = result.findings.filter((f) => f.category === 'UX Heuristics');
    expect(heuristicFindings.length).toBeGreaterThan(0);
    expect(heuristicFindings.every((f) => f.ruleId.startsWith('heuristics.'))).toBe(true);
    expect(heuristicFindings.some((f) => f.ruleId.startsWith('consistency.'))).toBe(false);
    expect(heuristicFindings.some((f) => f.ruleId.startsWith('navigation.'))).toBe(false);
  });
});
