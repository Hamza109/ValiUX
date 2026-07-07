import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { FormRuleConfig } from '../../types/form-rule.types';
import { createFormFinding } from '../../utils/finding-factory';
import { hasErrorVariant } from '../../utils/variant-detect';

const MISSING_ERROR_STATE_RULE = 'forms.error_state.missing';

function isInputField(component: ClassifiedComponent): boolean {
  return component.componentType === 'input_field';
}

export function evaluateMissingErrorStates(
  components: ClassifiedComponent[],
  variablesComponents: VariablesComponentsDataset | undefined,
  config: FormRuleConfig,
  submitButtonNodeIds: Set<string>,
): RuleFinding[] {
  if (!variablesComponents) {
    return [];
  }

  const findings: RuleFinding[] = [];

  for (const component of components) {
    if (!isInputField(component) || submitButtonNodeIds.has(component.nodeId)) {
      continue;
    }

    if (!component.componentId) {
      continue;
    }

    if (hasErrorVariant(component.componentId, variablesComponents, config)) {
      continue;
    }

    findings.push(
      createFormFinding({
        ruleId: MISSING_ERROR_STATE_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Input missing error state variant',
        description: `Input "${component.name}" does not define an error state variant in the design system.`,
        reason: 'Form inputs should expose error styling for validation feedback.',
        recommendation: 'Add an error or invalid variant to the input component set.',
        impact: 'Validation failures may be invisible or inconsistent in the UI.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
