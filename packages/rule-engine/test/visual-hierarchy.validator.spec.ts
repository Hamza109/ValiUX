import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { loadVisualHierarchyConfig } from '../src/config/load-visual-hierarchy-config';
import { runVisualHierarchyRules } from '../src/validators/visual-hierarchy/visual-hierarchy.validator';
import { evaluateEmphasis } from '../src/validators/visual-hierarchy/emphasis.rule';
import { evaluateGrouping } from '../src/validators/visual-hierarchy/grouping.rule';

const vhDir = join(__dirname, 'fixtures', 'visual-hierarchy');

function loadJson<T>(name: string): T {
  return JSON.parse(readFileSync(join(vhDir, name), 'utf-8')) as T;
}

describe('evaluateEmphasis', () => {
  const config = loadVisualHierarchyConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags weak heading emphasis relative to body text', () => {
    const typography = loadJson<TypographyDataset>('weak-heading-emphasis-typography.json');
    const hierarchy = loadJson<DesignHierarchy>('weak-heading-emphasis-hierarchy.json');
    const findings = evaluateEmphasis(typography, undefined, hierarchy, undefined, undefined, config);

    expect(findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.heading_too_weak')).toBe(true);
    expect(findings.every((f) => f.category === 'Visual Hierarchy')).toBe(true);
  });

  it('flags CTA that is not prominent over sibling actions', () => {
    const classification = loadJson<ComponentClassificationDataset>('cta-not-prominent-classification.json');
    const layout = loadJson<LayoutDataset>('cta-not-prominent-layout.json');
    const findings = evaluateEmphasis(undefined, layout, undefined, classification, undefined, config);

    expect(findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.cta_not_prominent')).toBe(true);
  });

  it('flags equal-weight sibling headings', () => {
    const typography = loadJson<TypographyDataset>('equal-weight-siblings-typography.json');
    const hierarchy = loadJson<DesignHierarchy>('equal-weight-siblings-hierarchy.json');
    const findings = evaluateEmphasis(typography, undefined, hierarchy, undefined, undefined, config);

    expect(findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.equal_weight_conflict')).toBe(
      true,
    );
  });

  it('uses distinct ruleIds from typography hierarchy rules (US-019 boundary)', () => {
    const typography = loadJson<TypographyDataset>('weak-heading-emphasis-typography.json');
    const hierarchy = loadJson<DesignHierarchy>('weak-heading-emphasis-hierarchy.json');
    const findings = evaluateEmphasis(typography, undefined, hierarchy, undefined, undefined, config);

    expect(findings.some((f) => f.ruleId.startsWith('visual_hierarchy.'))).toBe(true);
    expect(findings.some((f) => f.ruleId.startsWith('typography.'))).toBe(false);
  });
});

describe('evaluateGrouping', () => {
  const config = loadVisualHierarchyConfig();
  if ('success' in config) {
    throw new Error('config load failed');
  }

  it('flags content groups missing section headers', () => {
    const typography = loadJson<TypographyDataset>('missing-section-header-typography.json');
    const hierarchy = loadJson<DesignHierarchy>('missing-section-header-hierarchy.json');
    const findings = evaluateGrouping(typography, undefined, hierarchy, config);

    expect(findings.some((f) => f.ruleId === 'visual_hierarchy.grouping.missing_section_header')).toBe(
      true,
    );
  });

  it('flags inconsistent indentation among sibling groups', () => {
    const hierarchy = loadJson<DesignHierarchy>('inconsistent-group-indent-hierarchy.json');
    const layout = loadJson<LayoutDataset>('inconsistent-group-indent-layout.json');
    const findings = evaluateGrouping(undefined, layout, hierarchy, config);

    expect(findings.some((f) => f.ruleId === 'visual_hierarchy.grouping.inconsistent_indent')).toBe(
      true,
    );
  });
});

describe('runVisualHierarchyRules', () => {
  it('returns empty findings when typography and layout are absent', () => {
    const result = runVisualHierarchyRules({});

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'visual-hierarchy/v1',
    });
  });

  it('aggregates emphasis and grouping violations', () => {
    const typography = loadJson<TypographyDataset>('weak-heading-emphasis-typography.json');
    const hierarchy = loadJson<DesignHierarchy>('weak-heading-emphasis-hierarchy.json');
    const classification = loadJson<ComponentClassificationDataset>('cta-not-prominent-classification.json');
    const layout = loadJson<LayoutDataset>('cta-not-prominent-layout.json');

    const headingResult = runVisualHierarchyRules({ typography, hierarchy });
    const ctaResult = runVisualHierarchyRules({ classification, layout });
    const equalWeightResult = runVisualHierarchyRules({
      typography: loadJson('equal-weight-siblings-typography.json'),
      hierarchy: loadJson('equal-weight-siblings-hierarchy.json'),
    });
    const missingHeaderResult = runVisualHierarchyRules({
      typography: loadJson('missing-section-header-typography.json'),
      hierarchy: loadJson('missing-section-header-hierarchy.json'),
    });
    const indentResult = runVisualHierarchyRules({
      hierarchy: loadJson('inconsistent-group-indent-hierarchy.json'),
      layout: loadJson('inconsistent-group-indent-layout.json'),
    });

    expect(
      headingResult.success &&
        headingResult.findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.heading_too_weak'),
    ).toBe(true);
    expect(
      ctaResult.success &&
        ctaResult.findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.cta_not_prominent'),
    ).toBe(true);
    expect(
      equalWeightResult.success &&
        equalWeightResult.findings.some((f) => f.ruleId === 'visual_hierarchy.emphasis.equal_weight_conflict'),
    ).toBe(true);
    expect(
      missingHeaderResult.success &&
        missingHeaderResult.findings.some(
          (f) => f.ruleId === 'visual_hierarchy.grouping.missing_section_header',
        ),
    ).toBe(true);
    expect(
      indentResult.success &&
        indentResult.findings.some((f) => f.ruleId === 'visual_hierarchy.grouping.inconsistent_indent'),
    ).toBe(true);
  });
});
