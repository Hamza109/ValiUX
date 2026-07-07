import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ConsistencyRuleConfig } from '../../types/consistency-rule.types';
import { exceedsNumericTolerance } from '../../utils/compare-application';
import { createConsistencyFinding } from '../../utils/finding-factory';
import { groupByComponentType } from '../../utils/group-by-component-type';
import { extractCornerRadius } from '../../utils/radius-extract';

const USAGE_INCONSISTENT_RULE = 'consistency.component.usage_inconsistent';

export function evaluateComponentUsageInconsistent(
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
    const layoutEntries = group.components
      .map((component) => ({
        component,
        layout: layout.entries.find((entry) => entry.nodeId === component.nodeId),
        radius:
          component.componentType === 'button'
            ? undefined
            : extractCornerRadius(component.nodeId, layout),
      }))
      .filter((item): item is typeof item & { layout: NonNullable<typeof item.layout> } =>
        Boolean(item.layout),
      );

    if (layoutEntries.length < config.minInstancesForComparison) {
      continue;
    }

    const baseline = layoutEntries[0];
    const mismatch = layoutEntries.slice(1).find((entry) => {
      const widthMismatch = exceedsNumericTolerance(
        baseline.layout.width,
        entry.layout.width,
        config.dimensionTolerancePx,
      );
      const heightMismatch = exceedsNumericTolerance(
        baseline.layout.height,
        entry.layout.height,
        config.dimensionTolerancePx,
      );
      const radiusMismatch =
        typeof baseline.radius === 'number' &&
        typeof entry.radius === 'number' &&
        exceedsNumericTolerance(baseline.radius, entry.radius, config.radiusTolerancePx);

      return widthMismatch || heightMismatch || radiusMismatch;
    });

    if (!mismatch) {
      continue;
    }

    findings.push(
      createConsistencyFinding({
        ruleId: USAGE_INCONSISTENT_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Inconsistent component usage pattern',
        description: `${group.componentType} "${mismatch.component.name}" dimensions (${mismatch.layout.width}×${mismatch.layout.height}) differ from peer instances.`,
        reason: 'Same component types should share consistent structural dimensions.',
        recommendation: 'Normalize width, height, or corner radius across same-type instances.',
        impact: 'Dimension drift makes component families appear visually incompatible.',
        nodeId: mismatch.component.nodeId,
        name: mismatch.component.name,
      }),
    );
  }

  return findings;
}
