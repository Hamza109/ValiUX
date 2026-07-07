import { loadSpacingConfig } from '../../config/load-spacing-config';
import {
  RULE_LAYOUT_INVALID,
  RULE_LAYOUT_MISSING,
  RULE_VALIDATION_FAILED,
} from '../../types/rule-error.codes';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { SpacingRuleInput, SpacingRuleResult } from '../../types/spacing-rule.types';
import { evaluateCrossContainerSpacing } from './cross-container-spacing.rule';
import { evaluateItemSpacing } from './item-spacing.rule';
import { evaluatePaddingConsistency } from './padding-consistency.rule';

function dedupeFindings(findings: RuleFinding[]): RuleFinding[] {
  const seen = new Set<string>();
  const result: RuleFinding[] = [];

  for (const finding of findings) {
    const key = `${finding.ruleId}:${finding.componentRef.nodeId}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(finding);
  }

  return result;
}

function validateSpacingInput(input: SpacingRuleInput): SpacingRuleResult | null {
  if (!input.layout) {
    return {
      success: false,
      errorCode: RULE_LAYOUT_MISSING,
      errorMessage: 'Layout dataset is required for spacing rule validation',
    };
  }

  if (!input.layout.rootNodeId) {
    return {
      success: false,
      errorCode: RULE_LAYOUT_INVALID,
      errorMessage: 'Layout dataset must include rootNodeId',
    };
  }

  return null;
}

export function runSpacingRules(input: SpacingRuleInput): SpacingRuleResult {
  try {
    const validationError = validateSpacingInput(input);
    if (validationError) {
      return validationError;
    }

    const { layout } = input;

    const autoLayoutEntries = layout.entries.filter((entry) => entry.autoLayout);
    if (autoLayoutEntries.length === 0) {
      return { success: true, findings: [], ruleSetVersion: 'spacing/v1' };
    }

    const configResult = loadSpacingConfig();
    if ('success' in configResult) {
      return configResult;
    }
    const config = configResult;

    const allFindings = [
      ...evaluateItemSpacing(layout.entries, config),
      ...evaluatePaddingConsistency(layout.entries, config),
      ...evaluateCrossContainerSpacing(layout.entries, config),
    ];

    return {
      success: true,
      findings: dedupeFindings(allFindings),
      ruleSetVersion: config.version,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown spacing validation error';
    return {
      success: false,
      errorCode: RULE_VALIDATION_FAILED,
      errorMessage: message,
    };
  }
}
