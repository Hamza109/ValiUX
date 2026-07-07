import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { isPrimaryActionName } from '../../utils/heuristic-emphasis-detect';
import {
  collectAllClassifiedComponents,
  groupComponentsBySection,
} from '../../utils/section-group';

const MULTIPLE_PRIMARY_CTAS_RULE = 'heuristics.cognitive_load.multiple_primary_ctas';

export function evaluateCognitiveLoad(
  classification: ComponentClassificationDataset,
  colors: ColorDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: HeuristicRuleConfig,
): RuleFinding[] {
  const buttons = collectAllClassifiedComponents(classification).filter(
    (component) => component.componentType === 'button',
  );
  const findings: RuleFinding[] = [];

  for (const section of groupComponentsBySection(buttons, hierarchy)) {
    const primaryButtons = section.components.filter(
      (component) =>
        isPrimaryActionName(component.name) ||
        Boolean(colors?.entries.some((entry) => entry.nodeId === component.nodeId && entry.usage === 'fill')),
    );

    if (primaryButtons.length <= config.maxPrimaryCtasPerSection) {
      continue;
    }

    const anchor = primaryButtons[config.maxPrimaryCtasPerSection];
    findings.push(
      createHeuristicFinding({
        ruleId: MULTIPLE_PRIMARY_CTAS_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Too many primary CTAs in one section',
        description: `Section "${section.parentName}" has ${primaryButtons.length} high-emphasis actions, exceeding the limit of ${config.maxPrimaryCtasPerSection}.`,
        reason: 'Multiple competing primary actions increase cognitive load and decision friction.',
        recommendation: 'Designate one primary action and demote others to secondary styling.',
        impact: 'Users may hesitate when several actions appear equally important.',
        nodeId: anchor.nodeId,
        name: anchor.name,
      }),
    );
  }

  return findings;
}
