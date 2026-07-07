import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ConsistencyRuleConfig } from '../../types/consistency-rule.types';
import { hexColorsDiffer } from '../../utils/compare-application';
import { createConsistencyFinding } from '../../utils/finding-factory';
import { groupByComponentType } from '../../utils/group-by-component-type';

const COLOR_APPLICATION_RULE = 'consistency.color.application_mismatch';

function fillHexForNode(nodeId: string, colors?: ColorDataset): string | undefined {
  const fill = colors?.entries.find((entry) => entry.nodeId === nodeId && entry.usage === 'fill');
  return fill?.color?.hex;
}

export function evaluateColorApplicationMismatch(
  colors: ColorDataset | undefined,
  classification: ComponentClassificationDataset | undefined,
  config: ConsistencyRuleConfig,
): RuleFinding[] {
  if (!colors || !classification) {
    return [];
  }

  const allComponents = [
    ...classification.interactive.classifiedComponents,
    ...classification.navigation.classifiedComponents,
    ...classification.content.classifiedComponents,
  ];
  const findings: RuleFinding[] = [];

  for (const group of groupByComponentType(allComponents, config.minInstancesForComparison)) {
    const colorEntries = group.components
      .map((component) => ({
        component,
        hex: fillHexForNode(component.nodeId, colors),
      }))
      .filter((item): item is { component: typeof item.component; hex: string } =>
        Boolean(item.hex),
      );

    if (colorEntries.length < config.minInstancesForComparison) {
      continue;
    }

    const baseline = colorEntries[0];
    const mismatch = colorEntries
      .slice(1)
      .find((entry) => hexColorsDiffer(baseline.hex, entry.hex, config.colorHexTolerance));

    if (!mismatch) {
      continue;
    }

    findings.push(
      createConsistencyFinding({
        ruleId: COLOR_APPLICATION_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Color application mismatch across instances',
        description: `${group.componentType} "${mismatch.component.name}" uses fill ${mismatch.hex} while peers use ${baseline.hex}.`,
        reason: 'Same component types should apply consistent fill colors.',
        recommendation: 'Bind instances to the same color token or align fill values.',
        impact: 'Color drift weakens visual cohesion across reused components.',
        nodeId: mismatch.component.nodeId,
        name: mismatch.component.name,
      }),
    );
  }

  return findings;
}
