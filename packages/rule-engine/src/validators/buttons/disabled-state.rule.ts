import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ButtonRuleConfig } from '../../types/button-rule.types';
import { createButtonFinding } from '../../utils/finding-factory';
import { hasDisabledVariant } from '../../utils/variant-detect';

const DISABLED_MISSING_RULE = 'buttons.state.disabled_missing';

export function evaluateDisabledState(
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

    if (hasDisabledVariant(component.componentId, variablesComponents, config)) {
      continue;
    }

    findings.push(
      createButtonFinding({
        ruleId: DISABLED_MISSING_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Button missing disabled state',
        description: `Button "${component.name}" does not define a disabled state variant.`,
        reason: 'Interactive buttons should communicate disabled availability in the design system.',
        recommendation: 'Add a disabled variant to the button component set.',
        impact: 'Disabled actions may look active or behave inconsistently across states.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
