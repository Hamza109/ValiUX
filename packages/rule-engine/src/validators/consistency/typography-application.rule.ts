import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ConsistencyRuleConfig } from '../../types/consistency-rule.types';
import { exceedsNumericTolerance } from '../../utils/compare-application';
import { createConsistencyFinding } from '../../utils/finding-factory';
import { groupByComponentType } from '../../utils/group-by-component-type';

const TYPOGRAPHY_APPLICATION_RULE = 'consistency.typography.application_mismatch';

function typographyForComponent(nodeId: string, typography?: TypographyDataset) {
  if (!typography) {
    return undefined;
  }

  const direct = typography.entries.find((entry) => entry.nodeId === nodeId);
  if (direct) {
    return direct;
  }

  return typography.entries.find((entry) => entry.parentNodeId === nodeId);
}

export function evaluateTypographyApplicationMismatch(
  typography: TypographyDataset | undefined,
  classification: ComponentClassificationDataset | undefined,
  config: ConsistencyRuleConfig,
): RuleFinding[] {
  if (!typography || !classification) {
    return [];
  }

  const allComponents = [
    ...classification.interactive.classifiedComponents,
    ...classification.navigation.classifiedComponents,
    ...classification.content.classifiedComponents,
  ];
  const findings: RuleFinding[] = [];

  for (const group of groupByComponentType(allComponents, config.minInstancesForComparison)) {
    const typographyEntries = group.components
      .map((component) => ({
        component,
        entry: typographyForComponent(component.nodeId, typography),
      }))
      .filter((item): item is { component: typeof item.component; entry: NonNullable<typeof item.entry> } =>
        Boolean(item.entry),
      );

    if (typographyEntries.length < config.minInstancesForComparison) {
      continue;
    }

    const baseline = typographyEntries[0];
    for (const current of typographyEntries.slice(1)) {
      const sizeDelta = Math.abs(
        (current.entry.fontSize ?? 0) - (baseline.entry.fontSize ?? 0),
      );
      const weightDelta = Math.abs(
        (current.entry.fontWeight ?? 400) - (baseline.entry.fontWeight ?? 400),
      );
      const familyMismatch =
        baseline.entry.fontFamily &&
        current.entry.fontFamily &&
        baseline.entry.fontFamily !== current.entry.fontFamily;

      if (
        exceedsNumericTolerance(
          baseline.entry.fontSize ?? 0,
          current.entry.fontSize ?? 0,
          config.typographySizeTolerancePx,
        ) ||
        exceedsNumericTolerance(
          baseline.entry.fontWeight ?? 400,
          current.entry.fontWeight ?? 400,
          config.typographyWeightTolerance,
        ) ||
        familyMismatch
      ) {
        findings.push(
          createConsistencyFinding({
            ruleId: TYPOGRAPHY_APPLICATION_RULE,
            ruleSetVersion: config.version,
            severity: 'medium',
            title: 'Typography application mismatch across instances',
            description: `${group.componentType} "${current.component.name}" uses ${current.entry.fontSize ?? 0}px/${current.entry.fontWeight ?? 400} while peers use ${baseline.entry.fontSize ?? 0}px/${baseline.entry.fontWeight ?? 400}.`,
            reason: 'Same component types should apply consistent typography tokens.',
            recommendation: 'Align font family, size, and weight across same-type component instances.',
            impact: 'Typography drift makes reused components look visually unrelated.',
            nodeId: current.component.nodeId,
            name: current.component.name,
          }),
        );
        break;
      }
    }
  }

  return findings;
}
