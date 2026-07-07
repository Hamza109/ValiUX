import { createAccessibilityFinding } from '../../src/utils/finding-factory';

describe('createAccessibilityFinding', () => {
  it('always sets category to Accessibility', () => {
    const finding = createAccessibilityFinding({
      ruleId: 'accessibility.contrast.below_wcag_aa',
      ruleSetVersion: 'accessibility/v1',
      severity: 'high',
      title: 'Test',
      description: 'Test description',
      reason: 'Test reason',
      recommendation: 'Test recommendation',
      impact: 'Test impact',
      nodeId: '1:1',
      name: 'Node',
    });

    expect(finding.category).toBe('Accessibility');
    expect(finding.source).toBe('rule_engine');
    expect(finding.componentRef.nodeId).toBe('1:1');
  });
});
