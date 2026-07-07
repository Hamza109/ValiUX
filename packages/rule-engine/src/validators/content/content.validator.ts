import { loadContentConfig } from '../../config/load-content-config';
import { RULE_CONTENT_INVALID } from '../../types/rule-error.codes';
import type { ContentRuleInput, ContentRuleResult } from '../../types/content-rule.types';
import { evaluateHeadingClarity } from './heading-clarity.rule';
import { evaluateLabelClarity } from './label-clarity.rule';
import { evaluatePlaceholderClarity } from './placeholder-clarity.rule';

export function runContentRules(input: ContentRuleInput): ContentRuleResult {
  if (!input.typography || input.typography.entries.length === 0) {
    const hasInteractiveTargets = Boolean(
      input.classification?.interactive.classifiedComponents.some((component) =>
        ['button', 'input_field'].includes(component.componentType),
      ),
    );

    if (!hasInteractiveTargets) {
      return { success: true, findings: [], ruleSetVersion: 'content/v1' };
    }
  }

  const configResult = input.config ?? loadContentConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (config.minLabelLength < 1 || config.maxHeadingLength < 1) {
    return {
      success: false,
      errorCode: RULE_CONTENT_INVALID,
      errorMessage: 'Content rule config contains invalid threshold values',
    };
  }

  const interactiveComponents = input.classification?.interactive.classifiedComponents ?? [];
  const typography = input.typography;

  const findings = [
    ...evaluateLabelClarity(interactiveComponents, input.hierarchy, typography, config),
    ...(typography ? evaluateHeadingClarity(typography, input.hierarchy, config) : []),
    ...(typography ? evaluatePlaceholderClarity(typography, input.hierarchy, config) : []),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
