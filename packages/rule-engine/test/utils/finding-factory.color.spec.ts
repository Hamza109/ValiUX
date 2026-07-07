import { createColorFinding } from '../../src/utils/finding-factory';

describe('createColorFinding', () => {
  it('builds ADR-013 finding with Colors category', () => {
    const finding = createColorFinding({
      ruleId: 'color.contrast.below_wcag_aa',
      ruleSetVersion: 'color/v1',
      severity: 'high',
      title: 'Low contrast',
      description: 'Contrast too low',
      reason: 'Readability',
      recommendation: 'Increase contrast',
      impact: 'Accessibility',
      nodeId: '10:110',
      name: 'Label',
    });

    expect(finding.category).toBe('Colors');
    expect(finding.source).toBe('rule_engine');
    expect(finding.ruleId).toBe('color.contrast.below_wcag_aa');
    expect(finding.componentRef).toEqual({ nodeId: '10:110', name: 'Label' });
  });
});
