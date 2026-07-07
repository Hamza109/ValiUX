import type { TypographyEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { InferredRole, TypographyRuleConfig } from '../../types/typography-rule.types';
import { createTypographyFinding } from '../../utils/finding-factory';
import { isDisplayFont } from '../../utils/typography-helpers';

const DISPLAY_ON_BODY_RULE = 'typography.font_usage.display_on_body';
const LONG_DISPLAY_TEXT_THRESHOLD = 80;

export function evaluateFontUsage(
  entries: TypographyEntry[],
  roles: Map<string, InferredRole>,
  config: TypographyRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    const role = roles.get(entry.nodeId) ?? 'body';
    if (role !== 'body') {
      continue;
    }

    const isDisplay = isDisplayFont(entry.fontFamily, config.displayFontFamilies);
    const textLength = entry.characters?.length ?? 0;

    if (!isDisplay) {
      continue;
    }

    if (textLength > LONG_DISPLAY_TEXT_THRESHOLD || textLength > 0) {
      findings.push(
        createTypographyFinding({
          ruleId: DISPLAY_ON_BODY_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Display font used on body text',
          description: `Body text "${entry.name}" uses display font "${entry.fontFamily}".`,
          reason: 'Decorative fonts reduce readability when used for body-length content.',
          recommendation: 'Use a readable sans-serif or serif font for body copy; reserve display fonts for headings.',
          impact: 'Long passages in display fonts are harder to read and may appear unprofessional.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
