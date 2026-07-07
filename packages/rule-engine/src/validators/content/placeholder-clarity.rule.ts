import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ContentRuleConfig } from '../../types/content-rule.types';
import { createContentFinding } from '../../utils/finding-factory';
import { inferRoleFromName } from '../../utils/naming-heuristics';
import {
  hasUnexpandedAbbreviation,
  matchesPlaceholderPattern,
} from '../../utils/placeholder-match';
import { inferTextRoles } from '../../utils/role-inference';

const PLACEHOLDER_LIKE_TEXT_RULE = 'content.clarity.placeholder_like_text';
const ABBREVIATION_UNEXPANDED_RULE = 'content.clarity.abbreviation_unexpanded';

function isLabelOrHeadingEntry(
  entry: TypographyDataset['entries'][number],
  roles: Map<string, import('../../types/typography-rule.types').InferredRole>,
): boolean {
  const role = roles.get(entry.nodeId);
  if (role === 'heading' || role === 'label') {
    return true;
  }

  const namedRole = inferRoleFromName(entry.name);
  return namedRole === 'heading' || namedRole === 'label';
}

export function evaluatePlaceholderClarity(
  typography: TypographyDataset,
  hierarchy: DesignHierarchy | undefined,
  config: ContentRuleConfig,
): RuleFinding[] {
  const roles = inferTextRoles(typography.entries, hierarchy);
  const findings: RuleFinding[] = [];

  for (const entry of typography.entries) {
    const text = entry.characters?.trim();
    if (!text) {
      continue;
    }

    if (matchesPlaceholderPattern(text, config.placeholderPatterns)) {
      findings.push(
        createContentFinding({
          ruleId: PLACEHOLDER_LIKE_TEXT_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Placeholder-like copy detected',
          description: `Text "${text}" in "${entry.name}" matches a configured placeholder pattern.`,
          reason: 'Placeholder strings in production UI reduce content clarity.',
          recommendation: 'Replace placeholder copy with meaningful user-facing content.',
          impact: 'Users may see unfinished or generic copy in the live experience.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }

    if (
      isLabelOrHeadingEntry(entry, roles) &&
      hasUnexpandedAbbreviation(text, config.abbreviationAllowlist)
    ) {
      findings.push(
        createContentFinding({
          ruleId: ABBREVIATION_UNEXPANDED_RULE,
          ruleSetVersion: config.version,
          severity: 'low',
          title: 'Unexpanded abbreviation in label or heading',
          description: `Text "${text}" in "${entry.name}" contains a terse abbreviation that may be unclear.`,
          reason: 'Unexpanded abbreviations can reduce comprehension for some users.',
          recommendation: 'Spell out abbreviations on first use or use the full term in labels.',
          impact: 'Users may not understand abbreviated labels without additional context.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
