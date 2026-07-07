import { loadButtonConfig } from '../../config/load-button-config';
import { RULE_BUTTONS_INVALID } from '../../types/rule-error.codes';
import type { ButtonRuleInput, ButtonRuleResult } from '../../types/button-rule.types';
import { evaluateCtaVisibility } from './cta-visibility.rule';
import { evaluateDisabledState } from './disabled-state.rule';
import { evaluateHoverState } from './hover-state.rule';
import { evaluateButtonMinSize } from './min-size.rule';
import { evaluateRadiusConsistency } from './radius-consistency.rule';

function hasClassifiedButtons(classification: ButtonRuleInput['classification']): boolean {
  return Boolean(
    classification?.interactive.classifiedComponents.some(
      (component) => component.componentType === 'button',
    ),
  );
}

export function runButtonRules(input: ButtonRuleInput): ButtonRuleResult {
  if (!input.classification || !hasClassifiedButtons(input.classification)) {
    return { success: true, findings: [], ruleSetVersion: 'buttons/v1' };
  }

  const configResult = loadButtonConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (
    config.minButtonWidthPx <= 0 ||
    config.minButtonHeightPx <= 0 ||
    config.radiusTolerancePx < 0 ||
    config.ctaMinContrastRatio <= 0
  ) {
    return {
      success: false,
      errorCode: RULE_BUTTONS_INVALID,
      errorMessage: 'Button rule config contains invalid threshold values',
    };
  }

  const components = input.classification.interactive.classifiedComponents;

  const findings = [
    ...evaluateButtonMinSize(components, input.layout, config),
    ...evaluateCtaVisibility(components, input.colors, config),
    ...evaluateRadiusConsistency(components, input.layout, config),
    ...evaluateDisabledState(components, input.variablesComponents, config),
    ...evaluateHoverState(components, input.variablesComponents, config),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
