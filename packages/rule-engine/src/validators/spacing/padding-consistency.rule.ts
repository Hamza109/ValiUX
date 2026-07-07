import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { SpacingRuleConfig } from '../../types/spacing-rule.types';
import { isOnScale } from '../../utils/spacing-scale';
import { createSpacingFinding } from '../../utils/finding-factory';

const PADDING_OFF_SCALE_RULE = 'spacing.padding.off_scale';
const PADDING_ASYMMETRIC_RULE = 'spacing.padding.asymmetric';

export function evaluatePaddingConsistency(
  entries: LayoutEntry[],
  config: SpacingRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    if (!entry.autoLayout) {
      continue;
    }

    const { paddingTop, paddingRight, paddingBottom, paddingLeft } = entry.autoLayout;
    const paddings = [
      { side: 'top', value: paddingTop },
      { side: 'right', value: paddingRight },
      { side: 'bottom', value: paddingBottom },
      { side: 'left', value: paddingLeft },
    ];

    for (const padding of paddings) {
      if (!isOnScale(padding.value, config.allowedSpacingScale)) {
        findings.push(
          createSpacingFinding({
            ruleId: PADDING_OFF_SCALE_RULE,
            ruleSetVersion: config.version,
            severity: 'medium',
            title: 'Off-scale padding',
            description: `Auto-layout "${entry.name}" has ${padding.side} padding of ${padding.value}px off the spacing scale.`,
            reason: 'Padding should use values from the design spacing scale.',
            recommendation: `Use padding from the allowed scale: ${config.allowedSpacingScale.join(', ')}px.`,
            impact: 'Off-scale padding weakens design system consistency.',
            nodeId: entry.nodeId,
            name: entry.name,
          }),
        );
      }
    }

    if (config.requireSymmetricPadding) {
      const verticalMatch = paddingTop === paddingBottom;
      const horizontalMatch = paddingLeft === paddingRight;

      if (!verticalMatch || !horizontalMatch) {
        findings.push(
          createSpacingFinding({
            ruleId: PADDING_ASYMMETRIC_RULE,
            ruleSetVersion: config.version,
            severity: 'low',
            title: 'Asymmetric padding',
            description: `Auto-layout "${entry.name}" has asymmetric padding values.`,
            reason: 'Symmetric padding creates balanced visual containers.',
            recommendation: 'Use equal padding on opposing sides.',
            impact: 'Asymmetric padding may appear unintentional.',
            nodeId: entry.nodeId,
            name: entry.name,
          }),
        );
      }
    }
  }

  return findings;
}
