import { loadAccessibilityConfig } from '../../config/load-accessibility-config';
import {
  RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED,
  RULE_ACCESSIBILITY_INVALID,
} from '../../types/rule-error.codes';
import type {
  AccessibilityRuleInput,
  AccessibilityRuleResult,
} from '../../types/accessibility-rule.types';
import { evaluateAccessibilityContrast } from './contrast.rule';
import { evaluateTouchTargets } from './touch-target.rule';
import { evaluateTextSize } from './text-size.rule';

function hasAccessibilityInput(input: AccessibilityRuleInput): boolean {
  return Boolean(
    input.colors?.contrastPairs?.length ||
      input.typography?.entries?.length ||
      input.classification?.interactive?.classifiedComponents?.length,
  );
}

export function runAccessibilityRules(input: AccessibilityRuleInput): AccessibilityRuleResult {
  if (!hasAccessibilityInput(input)) {
    return { success: true, findings: [], ruleSetVersion: 'accessibility/v1' };
  }

  const configResult = loadAccessibilityConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (
    config.wcagAaNormalTextRatio <= 0 ||
    config.minTouchTargetPx <= 0 ||
    config.minBodyTextSizePx <= 0
  ) {
    return {
      success: false,
      errorCode: RULE_ACCESSIBILITY_INVALID,
      errorMessage: 'Accessibility rule config contains invalid threshold values',
    };
  }

  const findings = [
    ...(input.colors?.contrastPairs
      ? evaluateAccessibilityContrast(input.colors.contrastPairs, config)
      : []),
    ...(input.classification?.interactive?.classifiedComponents
      ? evaluateTouchTargets(
          input.classification.interactive.classifiedComponents,
          input.layout,
          config,
        )
      : []),
    ...(input.typography?.entries
      ? evaluateTextSize(input.typography, config, input.hierarchy)
      : []),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}

export function runAccessibilityRulesOrThrow(input: AccessibilityRuleInput) {
  const result = runAccessibilityRules(input);

  if (!result.success) {
    if (result.errorCode === RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED) {
      throw new Error(result.errorMessage);
    }
    throw new Error(result.errorMessage);
  }

  return result;
}
