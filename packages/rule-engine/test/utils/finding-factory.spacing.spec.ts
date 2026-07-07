import { createSpacingFinding } from '../../src/utils/finding-factory';

describe('createSpacingFinding', () => {
  it('always uses Spacing category', () => {
    const finding = createSpacingFinding({
      ruleId: 'spacing.item.off_scale',
      ruleSetVersion: 'spacing/v1',
      severity: 'medium',
      title: 'Off scale',
      description: 'desc',
      reason: 'reason',
      recommendation: 'rec',
      impact: 'impact',
      nodeId: '1:1',
    });

    expect(finding.category).toBe('Spacing');
    expect(finding.category).not.toBe('Layout');
  });
});
