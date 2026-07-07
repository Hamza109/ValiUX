import { loadConsistencyConfig } from '../../config/load-consistency-config';
import { RULE_CONSISTENCY_INVALID } from '../../types/rule-error.codes';
import type { ConsistencyRuleInput, ConsistencyRuleResult } from '../../types/consistency-rule.types';
import { evaluateColorApplicationMismatch } from './color-application.rule';
import { evaluateComponentOverrideDrift } from './component-override.rule';
import { evaluateComponentUsageInconsistent } from './component-usage.rule';
import { evaluateSpacingApplicationMismatch } from './spacing-application.rule';
import { evaluateTypographyApplicationMismatch } from './typography-application.rule';
import { evaluateVariableTokenMismatch } from './variable-token.rule';

export function runConsistencyRules(input: ConsistencyRuleInput): ConsistencyRuleResult {
  if (!input.variablesComponents || !input.classification) {
    return { success: true, findings: [], ruleSetVersion: 'consistency/v1' };
  }

  const configResult = input.config ?? loadConsistencyConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (config.minInstancesForComparison < 2) {
    return {
      success: false,
      errorCode: RULE_CONSISTENCY_INVALID,
      errorMessage: 'Consistency rule config contains invalid threshold values',
    };
  }

  const findings = [
    ...evaluateVariableTokenMismatch(
      input.variablesComponents,
      input.classification,
      config,
    ),
    ...evaluateComponentOverrideDrift(input.variablesComponents, config),
    ...evaluateTypographyApplicationMismatch(
      input.typography,
      input.classification,
      config,
    ),
    ...evaluateColorApplicationMismatch(input.colors, input.classification, config),
    ...evaluateSpacingApplicationMismatch(input.layout, input.classification, config),
    ...evaluateComponentUsageInconsistent(input.layout, input.classification, config),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
