import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { SpacingRuleConfig } from '../../types/spacing-rule.types';
import { isOnScale } from '../../utils/spacing-scale';
import { createSpacingFinding } from '../../utils/finding-factory';

const ITEM_OFF_SCALE_RULE = 'spacing.item.off_scale';
const COUNTER_AXIS_OFF_SCALE_RULE = 'spacing.counter_axis.off_scale';

export function evaluateItemSpacing(
  entries: LayoutEntry[],
  config: SpacingRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    if (!entry.autoLayout) {
      continue;
    }

    const { itemSpacing, counterAxisSpacing } = entry.autoLayout;

    if (!isOnScale(itemSpacing, config.allowedSpacingScale)) {
      findings.push(
        createSpacingFinding({
          ruleId: ITEM_OFF_SCALE_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Off-scale item spacing',
          description: `Auto-layout "${entry.name}" uses itemSpacing of ${itemSpacing}px, which is not on the design spacing scale.`,
          reason: 'Consistent spacing values support design system compliance.',
          recommendation: `Use a spacing value from the allowed scale: ${config.allowedSpacingScale.join(', ')}px.`,
          impact: 'Off-scale spacing breaks visual rhythm and system consistency.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }

    if (
      typeof counterAxisSpacing === 'number' &&
      !isOnScale(counterAxisSpacing, config.allowedSpacingScale)
    ) {
      findings.push(
        createSpacingFinding({
          ruleId: COUNTER_AXIS_OFF_SCALE_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Off-scale counter-axis spacing',
          description: `Auto-layout "${entry.name}" uses counterAxisSpacing of ${counterAxisSpacing}px off the spacing scale.`,
          reason: 'Counter-axis spacing should follow the same scale as primary spacing.',
          recommendation: `Align counterAxisSpacing to the allowed scale: ${config.allowedSpacingScale.join(', ')}px.`,
          impact: 'Inconsistent counter-axis spacing reduces layout predictability.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
