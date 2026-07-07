import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { FormRuleConfig } from '../types/form-rule.types';

function matchesPattern(value: string, patterns: string[]): boolean {
  const normalized = value.toLowerCase();
  return patterns.some((pattern) => normalized.includes(pattern.toLowerCase()));
}

export function hasPlaceholderSignal(
  inputNodeId: string,
  inputName: string,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): boolean {
  if (matchesPattern(inputName, config.placeholderNamePatterns)) {
    return true;
  }

  if (!typography) {
    return false;
  }

  return typography.entries
    .filter((entry) => entry.nodeId === inputNodeId)
    .some(
      (entry) =>
        matchesPattern(entry.name, config.placeholderNamePatterns) ||
        matchesPattern(entry.characters ?? '', config.placeholderNamePatterns),
    );
}

export function isImproperPlaceholderUsage(
  inputNodeId: string,
  inputName: string,
  hasLabel: boolean,
  typography: TypographyDataset | undefined,
  config: FormRuleConfig,
): boolean {
  if (!config.placeholderAsLabelForbidden) {
    return false;
  }

  if (!hasLabel) {
    return false;
  }

  return hasPlaceholderSignal(inputNodeId, inputName, typography, config);
}
