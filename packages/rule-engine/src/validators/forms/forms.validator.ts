import { loadFormConfig } from '../../config/load-form-config';
import { RULE_FORMS_INVALID } from '../../types/rule-error.codes';
import type { FormRuleInput, FormRuleResult } from '../../types/form-rule.types';
import { evaluateImproperPlaceholders } from './improper-placeholder.rule';
import { evaluateMissingErrorStates } from './missing-error-state.rule';
import { evaluateMissingLabels } from './missing-label.rule';
import { evaluateMissingRequiredIndicators } from './missing-required-indicator.rule';
import { evaluateMissingValidationMessages } from './missing-validation-message.rule';

function hasFormInput(classification: FormRuleInput['classification']): boolean {
  return Boolean(
    classification?.interactive.classifiedComponents.some(
      (component) => component.componentType === 'input_field',
    ),
  );
}

function collectSubmitButtonNodeIds(classification: FormRuleInput['classification']): Set<string> {
  const submitIds = new Set<string>();
  if (!classification) {
    return submitIds;
  }

  for (const grouping of classification.interactive.formGroupings) {
    if (grouping.buttonNodeId) {
      submitIds.add(grouping.buttonNodeId);
    }
  }

  return submitIds;
}

export function runFormRules(input: FormRuleInput): FormRuleResult {
  if (!input.classification || !hasFormInput(input.classification)) {
    return { success: true, findings: [], ruleSetVersion: 'forms/v1' };
  }

  const configResult = loadFormConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (config.labelSiblingSearchDepth < 0) {
    return {
      success: false,
      errorCode: RULE_FORMS_INVALID,
      errorMessage: 'Form rule config contains invalid heuristic values',
    };
  }

  const components = input.classification.interactive.classifiedComponents;
  const submitButtonNodeIds = collectSubmitButtonNodeIds(input.classification);

  const findings = [
    ...evaluateMissingLabels(
      components,
      input.hierarchy,
      input.typography,
      config,
      submitButtonNodeIds,
    ),
    ...evaluateImproperPlaceholders(
      components,
      input.hierarchy,
      input.typography,
      config,
      submitButtonNodeIds,
    ),
    ...evaluateMissingRequiredIndicators(
      components,
      input.hierarchy,
      input.typography,
      config,
      submitButtonNodeIds,
    ),
    ...evaluateMissingErrorStates(
      components,
      input.variablesComponents,
      config,
      submitButtonNodeIds,
    ),
    ...evaluateMissingValidationMessages(
      input.classification.interactive.formGroupings,
      input.hierarchy,
      input.typography,
      config,
    ),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
