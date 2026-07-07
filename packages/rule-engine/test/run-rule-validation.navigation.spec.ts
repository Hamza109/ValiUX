import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, LayoutDataset } from '@ux-validator/design-extractor';
import { runRuleValidation } from '../src/orchestrator/run-rule-validation';

const navDir = join(__dirname, 'fixtures', 'navigation');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(navDir, name), 'utf-8')) as T;
}

describe('runRuleValidation navigation integration', () => {
  it('merges navigation findings when classification is present', () => {
    const result = runRuleValidation({
      jobId: 'job-nav',
      classification: loadJson<ComponentClassificationDataset>('tab-nav-classification.json'),
      hierarchy: loadJson<DesignHierarchy>('missing-nav-active-state-hierarchy.json'),
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.category === 'Navigation')).toBe(true);
    expect(result.findings.some((f) => f.ruleId === 'navigation.active_state.missing')).toBe(true);
    expect(result.ruleSetVersion).toContain('navigation/v1');
  });
});

describe('navigation touch target boundary with US-023', () => {
  it('uses navigation.touch_target ruleId not accessibility.touch_target', () => {
    const classification = loadJson<ComponentClassificationDataset>('tab-nav-classification.json');
    const hierarchy = {
      ...loadJson<DesignHierarchy>('tab-nav-hierarchy.json'),
      nodes: loadJson<DesignHierarchy>('tab-nav-hierarchy.json').nodes.filter(
        (node) => node.id !== '500:1130',
      ),
    };
    const layout = loadJson<LayoutDataset>('undersized-nav-item-layout.json');

    const result = runRuleValidation({
      jobId: 'job-nav-touch',
      classification,
      hierarchy,
      layout,
    });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.findings.some((f) => f.ruleId === 'navigation.touch_target.below_minimum')).toBe(
      true,
    );
    expect(
      result.findings.some((f) => f.ruleId === 'accessibility.touch_target.below_minimum'),
    ).toBe(false);
  });
});
