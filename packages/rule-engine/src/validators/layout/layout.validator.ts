import { loadLayoutConfig } from '../../config/load-layout-config';
import {
  RULE_LAYOUT_INVALID,
  RULE_LAYOUT_MISSING,
  RULE_VALIDATION_FAILED,
} from '../../types/rule-error.codes';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { LayoutRuleInput, LayoutRuleResult } from '../../types/layout-rule.types';
import { evaluateAlignment } from './alignment.rule';
import { evaluateGridConsistency } from './grid-consistency.rule';
import { evaluateResponsiveIndicators } from './responsive-indicators.rule';
import { evaluateWhitespace } from './whitespace.rule';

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

function validateLayoutInput(input: LayoutRuleInput): LayoutRuleResult | null {
  if (!input.layout) {
    return {
      success: false,
      errorCode: RULE_LAYOUT_MISSING,
      errorMessage: 'Layout dataset is required for layout rule validation',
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

export function runLayoutRules(input: LayoutRuleInput): LayoutRuleResult {
  try {
    const validationError = validateLayoutInput(input);
    if (validationError) {
      return validationError;
    }

    const { layout } = input;

    if (layout.entries.length === 0) {
      return { success: true, findings: [], ruleSetVersion: 'layout/v1' };
    }

    const configResult = loadLayoutConfig();
    if ('success' in configResult) {
      return configResult;
    }
    const config = configResult;

    const allFindings = [
      ...evaluateAlignment(layout.entries, config),
      ...evaluateGridConsistency(layout.entries, config),
      ...evaluateWhitespace(layout.entries, config),
      ...evaluateResponsiveIndicators(layout.entries, config),
    ];

    return {
      success: true,
      findings: dedupeFindings(allFindings),
      ruleSetVersion: config.version,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown layout validation error';
    return {
      success: false,
      errorCode: RULE_VALIDATION_FAILED,
      errorMessage: message,
    };
  }
}
