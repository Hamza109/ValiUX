import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const vhDir = join(__dirname, 'fixtures', 'visual-hierarchy');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(vhDir, name), 'utf-8')) as T;
}

describe('runRuleValidation visual hierarchy integration', () => {
  it('merges visual hierarchy findings when typography is present', () => {
    const result = runRuleValidation({
      jobId: 'job-vh',
      typography: loadJson<TypographyDataset>('weak-heading-emphasis-typography.json'),
      hierarchy: loadJson<DesignHierarchy>('weak-heading-emphasis-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Visual Hierarchy')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.heading_too_weak')).toBe(
      true,
    );
    expect(result.ruleSetVersion).toContain('visual-hierarchy/v1');
  });
});

describe('visual hierarchy boundary with US-019', () => {
  it('uses visual_hierarchy ruleIds not typography.hierarchy for emphasis issues', () => {
    const result = runRuleValidation({
      jobId: 'job-vh-boundary',
      typography: loadJson<TypographyDataset>('weak-heading-emphasis-typography.json'),
      hierarchy: loadJson<DesignHierarchy>('weak-heading-emphasis-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.heading_too_weak')).toBe(
      true,
    );
    expect(
      result.findings.some(
        (f) =>
          f.ruleId === 'visual_hierarchy.emphasis.heading_too_weak' &&
          f.category === 'Visual Hierarchy',
      ),
    ).toBe(true);
  });
});
