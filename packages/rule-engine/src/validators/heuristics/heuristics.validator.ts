import { loadHeuristicConfig } from '../../config/load-heuristic-config';
import { RULE_HEURISTICS_INVALID } from '../../types/rule-error.codes';
import type { HeuristicRuleInput, HeuristicRuleResult } from '../../types/heuristic-rule.types';
import { evaluateAffordanceConsistency } from './affordance-consistency.rule';
import { evaluateAestheticMinimalism } from './aesthetic-minimalism.rule';
import { evaluateCognitiveLoad } from './cognitive-load.rule';
import { evaluateErrorPrevention } from './error-prevention.rule';
import { evaluateRecognition } from './recognition.rule';
import { evaluateSystemStatus } from './system-status.rule';
import { evaluateUserControl } from './user-control.rule';

export function runHeuristicRules(input: HeuristicRuleInput): HeuristicRuleResult {
  if (!input.classification) {
    return { success: true, findings: [], ruleSetVersion: 'heuristics/v1' };
  }

  const configResult = input.config ?? loadHeuristicConfig();
  if ('success' in configResult) {
    return configResult;
  }
  const config = configResult;

  if (
    config.maxPrimaryCtasPerSection < 1 ||
    config.minIconOnlyClusterSize < 2 ||
    config.maxEmphasisElementsPerContainer < 1
  ) {
    return {
      success: false,
      errorCode: RULE_HEURISTICS_INVALID,
      errorMessage: 'Heuristic rule config contains invalid threshold values',
    };
  }

  const findings = [
    ...evaluateErrorPrevention(
      input.classification,
      input.colors,
      input.typography,
      input.hierarchy,
      config,
    ),
    ...evaluateUserControl(input.classification, input.typography, input.hierarchy, config),
    ...evaluateCognitiveLoad(input.classification, input.colors, input.hierarchy, config),
    ...evaluateRecognition(input.classification, input.typography, input.hierarchy, config),
    ...evaluateSystemStatus(input.classification, input.typography, input.hierarchy, config),
    ...evaluateAffordanceConsistency(
      input.classification,
      input.colors,
      input.hierarchy,
      config,
    ),
    ...evaluateAestheticMinimalism(
      input.classification,
      input.typography,
      input.hierarchy,
      config,
    ),
  ];

  return {
    success: true,
    findings,
    ruleSetVersion: config.version,
  };
}
