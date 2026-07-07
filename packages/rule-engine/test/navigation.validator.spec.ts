import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { runNavigationRules } from '../src/validators/navigation/navigation.validator';
import { evaluateNavigationConsistency } from '../src/validators/navigation/consistency.rule';
import { loadNavigationConfig } from '../src/config/load-navigation-config';
import { collectNavItemGroups } from '../src/utils/nav-item-collect';

const navDir = join(__dirname, 'fixtures', 'navigation');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(navDir, name), 'utf-8')) as T;
}

describe('evaluateNavigationConsistency', () => {
  it('flags style mismatch across sibling nav items', () => {
    const config = loadNavigationConfig();
    if ('success' in config) {
      throw new Error('config load failed');
    }

    const classification = loadJson<ComponentClassificationDataset>('tab-nav-classification.json');
    const hierarchy = loadJson<DesignHierarchy>('tab-nav-hierarchy.json');
    const typography = loadJson<TypographyDataset>('inconsistent-nav-styles-typography.json');
    const groups = collectNavItemGroups(classification.navigation.classifiedComponents, hierarchy);

    const findings = evaluateNavigationConsistency(groups, typography, undefined, hierarchy, config);

    expect(findings.some((f) => f.ruleId === 'navigation.consistency.style_mismatch')).toBe(true);
    expect(findings.every((f) => f.category === 'Navigation')).toBe(true);
  });
});

describe('runNavigationRules', () => {
  it('returns empty findings when no navigation targets exist', () => {
    const result = runNavigationRules({
      classification: {
        interactive: {
          fileId: 'f',
          rootNodeId: '1:1',
          hierarchyRootNodeId: '1:1',
          classifiedComponents: [],
          formGroupings: [],
          classifiedAt: '2026-07-06T00:00:00.000Z',
        },
        navigation: {
          fileId: 'f',
          rootNodeId: '1:1',
          hierarchyRootNodeId: '1:1',
          classifiedComponents: [],
          classifiedAt: '2026-07-06T00:00:00.000Z',
        },
        content: {
          fileId: 'f',
          rootNodeId: '1:1',
          hierarchyRootNodeId: '1:1',
          classifiedComponents: [],
          classifiedAt: '2026-07-06T00:00:00.000Z',
        },
      },
    });

    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'navigation/v1' });
  });

  it('aggregates navigation violations across rule families', () => {
    const classification = loadJson<ComponentClassificationDataset>('tab-nav-classification.json');
    const hierarchy = loadJson<DesignHierarchy>('tab-nav-hierarchy.json');
    const typography = loadJson<TypographyDataset>('inconsistent-nav-styles-typography.json');
    const layout = loadJson<LayoutDataset>('inconsistent-nav-spacing-layout.json');

    const styleResult = runNavigationRules({ classification, hierarchy, typography });
    const spacingResult = runNavigationRules({ classification, hierarchy, layout });
    const activeMissing = runNavigationRules({
      classification,
      hierarchy: loadJson('missing-nav-active-state-hierarchy.json'),
    });
    const activeAmbiguous = runNavigationRules({
      classification,
      hierarchy: loadJson('ambiguous-nav-active-state-hierarchy.json'),
    });
    const touchTarget = runNavigationRules({
      classification,
      hierarchy: {
        ...hierarchy,
        nodes: hierarchy.nodes.filter((node) => node.id !== '500:1130'),
      },
      layout: loadJson('undersized-nav-item-layout.json'),
    });
    const deepMenu = runNavigationRules({
      classification: loadJson('deep-menu-classification.json'),
      hierarchy: loadJson('deep-menu-hierarchy.json'),
    });

    expect(styleResult.success && styleResult.findings.some((f) => f.ruleId.includes('consistency'))).toBe(
      true,
    );
    expect(
      spacingResult.success &&
        spacingResult.findings.some((f) => f.ruleId === 'navigation.consistency.spacing_mismatch'),
    ).toBe(true);
    expect(
      activeMissing.success &&
        activeMissing.findings.some((f) => f.ruleId === 'navigation.active_state.missing'),
    ).toBe(true);
    expect(
      activeAmbiguous.success &&
        activeAmbiguous.findings.some((f) => f.ruleId === 'navigation.active_state.ambiguous'),
    ).toBe(true);
    expect(
      touchTarget.success &&
        touchTarget.findings.some((f) => f.ruleId === 'navigation.touch_target.below_minimum'),
    ).toBe(true);
    expect(
      deepMenu.success && deepMenu.findings.some((f) => f.ruleId === 'navigation.hierarchy.too_deep'),
    ).toBe(true);
  });
});
