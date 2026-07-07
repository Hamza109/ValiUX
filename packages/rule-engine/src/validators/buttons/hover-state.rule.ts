import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ButtonRuleConfig } from '../../types/button-rule.types';
import { createButtonFinding } from '../../utils/finding-factory';
import { hasHoverVariant } from '../../utils/variant-detect';

const HOVER_MISSING_RULE = 'buttons.state.hover_missing';

export function evaluateHoverState(
  components: ClassifiedComponent[],
  variablesComponents: VariablesComponentsDataset | undefined,
  config: ButtonRuleConfig,
): RuleFinding[] {
  if (!variablesComponents) {
    return [];
  }

  const findings: RuleFinding[] = [];

  for (const component of components) {
    if (component.componentType !== 'button' || !component.componentId) {
      continue;
    }

    if (hasHoverVariant(component.componentId, variablesComponents, config)) {
      continue;
    }

    findings.push(
      createButtonFinding({
        ruleId: HOVER_MISSING_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Button missing hover state',
        description: `Button "${component.name}" does not define a hover state variant.`,
        reason: 'Buttons should expose hover feedback for pointer interactions.',
        recommendation: 'Add a hover or pressed variant to the button component set.',
        impact: 'Users may receive weak affordance feedback on interaction.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
