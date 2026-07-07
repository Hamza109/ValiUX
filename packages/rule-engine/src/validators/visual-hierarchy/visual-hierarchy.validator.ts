import { loadVisualHierarchyConfig } from '../../config/load-visual-hierarchy-config';
import { RULE_VISUAL_HIERARCHY_INVALID } from '../../types/rule-error.codes';
import type {
  VisualHierarchyRuleInput,
  VisualHierarchyRuleResult,
} from '../../types/visual-hierarchy-rule.types';
import { evaluateEmphasis } from './emphasis.rule';
import { evaluateGrouping } from './grouping.rule';

export function runVisualHierarchyRules(
  input: VisualHierarchyRuleInput,
): VisualHierarchyRuleResult {
  if (!input.typography && !input.layout) {
    return { success: true, findings: [], ruleSetVersion: 'visual-hierarchy/v1' };
  }

  const configResult = input.config ?? loadVisualHierarchyConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (
    config.minHeadingBodySizeRatio <= 1 ||
    config.minCtaSizeDeltaPx < 0 ||
    config.groupMinChildCount < 2 ||
    config.indentTolerancePx < 0
  ) {
    return {
      success: false,
      errorCode: RULE_VISUAL_HIERARCHY_INVALID,
      errorMessage: 'Visual hierarchy rule config contains invalid threshold values',
    };
  }

  const findings = [
    ...evaluateEmphasis(
      input.typography,
      input.layout,
      input.hierarchy,
      input.classification,
      input.colors,
      config,
    ),
    ...evaluateGrouping(input.typography, input.layout, input.hierarchy, config),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
