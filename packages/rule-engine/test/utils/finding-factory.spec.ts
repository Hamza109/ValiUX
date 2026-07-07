import { createTypographyFinding } from '../../src/utils/finding-factory';

describe('createTypographyFinding', () => {
  it('builds ADR-013 finding with Typography category', () => {
    const finding = createTypographyFinding({
      ruleId: 'typography.hierarchy.flat_scale',
      ruleSetVersion: 'typography/v1',
      severity: 'medium',
      title: 'Flat hierarchy',
      description: 'Heading and body share font size',
      reason: 'Hierarchy unclear',
      recommendation: 'Increase heading size',
      impact: 'Reduced scannability',
      nodeId: '10:110',
      name: 'Heading',
    });

    expect(finding.category).toBe('Typography');
    expect(finding.source).toBe('rule_engine');
    expect(finding.ruleId).toBe('typography.hierarchy.flat_scale');
    expect(finding.componentRef).toEqual({ nodeId: '10:110', name: 'Heading' });
    expect(finding.id).toHaveLength(16);
  });
});
