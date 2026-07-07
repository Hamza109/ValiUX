import { loadColorConfig } from '../../config/load-color-config';
import {
  RULE_COLORS_INVALID,
  RULE_COLORS_MISSING,
  RULE_VALIDATION_FAILED,
} from '../../types/rule-error.codes';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ColorRuleInput, ColorRuleResult } from '../../types/color-rule.types';
import { evaluateConsistency } from './consistency.rule';
import { evaluateContrast } from './contrast.rule';
import { evaluatePrimaryUsage } from './primary-usage.rule';
import { evaluateSecondaryUsage } from './secondary-usage.rule';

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

function validateColorInput(input: ColorRuleInput): ColorRuleResult | null {
  if (!input.colors) {
    return {
      success: false,
      errorCode: RULE_COLORS_MISSING,
      errorMessage: 'Color dataset is required for color rule validation',
    };
  }

  if (!input.colors.rootNodeId) {
    return {
      success: false,
      errorCode: RULE_COLORS_INVALID,
      errorMessage: 'Color dataset must include rootNodeId',
    };
  }

  return null;
}

export function runColorRules(input: ColorRuleInput): ColorRuleResult {
  try {
    const validationError = validateColorInput(input);
    if (validationError) {
      return validationError;
    }

    const { colors } = input;

    if (colors.entries.length === 0 && colors.contrastPairs.length === 0) {
      return { success: true, findings: [], ruleSetVersion: 'color/v1' };
    }

    const configResult = loadColorConfig();
    if ('success' in configResult) {
      return configResult;
    }
    const config = configResult;

    const allFindings = [
      ...evaluateConsistency(colors.entries, config),
      ...evaluatePrimaryUsage(colors.entries, config),
      ...evaluateSecondaryUsage(colors.entries, config),
      ...evaluateContrast(colors.contrastPairs, config),
    ];

    return {
      success: true,
      findings: dedupeFindings(allFindings),
      ruleSetVersion: config.version,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown color validation error';
    return {
      success: false,
      errorCode: RULE_VALIDATION_FAILED,
      errorMessage: message,
    };
  }
}
