import type { LayoutEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { SpacingRuleConfig } from '../../types/spacing-rule.types';
import { groupByParent } from '../../utils/geometry';
import { compareSiblingSpacing } from '../../utils/spacing-scale';
import { createSpacingFinding } from '../../utils/finding-factory';

const SIBLING_MISMATCH_RULE = 'spacing.consistency.sibling_mismatch';

export function evaluateCrossContainerSpacing(
  entries: LayoutEntry[],
  config: SpacingRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const byParent = groupByParent(entries);

  for (const [, siblings] of byParent) {
    const autoLayoutSiblings = siblings.filter((entry) => entry.autoLayout);
    if (autoLayoutSiblings.length < 2) {
      continue;
    }

    const itemSpacings = autoLayoutSiblings.map((entry) => entry.autoLayout!.itemSpacing);
    if (compareSiblingSpacing(itemSpacings, config.maxSpacingDeltaPx)) {
      continue;
    }

    for (const entry of autoLayoutSiblings) {
      findings.push(
        createSpacingFinding({
          ruleId: SIBLING_MISMATCH_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Inconsistent sibling spacing',
          description: `Auto-layout siblings under the same parent use different itemSpacing values.`,
          reason: 'Sibling containers should share consistent spacing for visual harmony.',
          recommendation: 'Standardize itemSpacing across sibling auto-layout frames.',
          impact: 'Mixed spacing among siblings creates uneven visual rhythm.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
