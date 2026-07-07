import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ConsistencyRuleConfig } from '../../types/consistency-rule.types';
import { exceedsNumericTolerance } from '../../utils/compare-application';
import { createConsistencyFinding } from '../../utils/finding-factory';
import { groupByComponentType } from '../../utils/group-by-component-type';

const SPACING_APPLICATION_RULE = 'consistency.spacing.application_mismatch';

function spacingSignature(nodeId: string, layout?: LayoutDataset): string | undefined {
  const entry = layout?.entries.find((item) => item.nodeId === nodeId);
  if (!entry?.autoLayout) {
    return undefined;
  }

  const { paddingTop, paddingRight, paddingBottom, paddingLeft, itemSpacing } = entry.autoLayout;
  return `${paddingTop}:${paddingRight}:${paddingBottom}:${paddingLeft}:${itemSpacing}`;
}

export function evaluateSpacingApplicationMismatch(
  layout: LayoutDataset | undefined,
  classification: ComponentClassificationDataset | undefined,
  config: ConsistencyRuleConfig,
): RuleFinding[] {
  if (!layout || !classification) {
    return [];
  }

  const allComponents = [
    ...classification.interactive.classifiedComponents,
    ...classification.navigation.classifiedComponents,
    ...classification.content.classifiedComponents,
  ];
  const findings: RuleFinding[] = [];

  for (const group of groupByComponentType(allComponents, config.minInstancesForComparison)) {
    const spacingEntries = group.components
      .map((component) => ({
        component,
        signature: spacingSignature(component.nodeId, layout),
        layout: layout.entries.find((entry) => entry.nodeId === component.nodeId),
      }))
      .filter(
        (
          item,
        ): item is {
          component: typeof item.component;
          signature: string;
          layout: NonNullable<typeof item.layout>;
        } => Boolean(item.signature && item.layout?.autoLayout),
      );

    if (spacingEntries.length < config.minInstancesForComparison) {
      continue;
    }

    const baseline = spacingEntries[0];
    const mismatch = spacingEntries.slice(1).find((entry) => {
      const baselineSpacing = baseline.layout.autoLayout!;
      const currentSpacing = entry.layout.autoLayout!;
      return (
        exceedsNumericTolerance(
          baselineSpacing.paddingTop,
          currentSpacing.paddingTop,
          config.spacingTolerancePx,
        ) ||
        exceedsNumericTolerance(
          baselineSpacing.paddingLeft,
          currentSpacing.paddingLeft,
          config.spacingTolerancePx,
        ) ||
        exceedsNumericTolerance(
          baselineSpacing.itemSpacing,
          currentSpacing.itemSpacing,
          config.spacingTolerancePx,
        )
      );
    });

    if (!mismatch) {
      continue;
    }

    findings.push(
      createConsistencyFinding({
        ruleId: SPACING_APPLICATION_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Spacing application mismatch across instances',
        description: `${group.componentType} "${mismatch.component.name}" uses different padding or item spacing than peer instances.`,
        reason: 'Same component types should apply consistent spacing tokens.',
        recommendation: 'Align auto-layout padding and item spacing across same-type instances.',
        impact: 'Spacing drift makes component families feel visually inconsistent.',
        nodeId: mismatch.component.nodeId,
        name: mismatch.component.name,
      }),
    );
  }

  return findings;
}
