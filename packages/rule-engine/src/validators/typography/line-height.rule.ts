import type { TypographyEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { InferredRole, TypographyRuleConfig } from '../../types/typography-rule.types';
import { createTypographyFinding } from '../../utils/finding-factory';
import { getLineHeightRatio } from '../../utils/typography-helpers';

const BELOW_MINIMUM_RULE = 'typography.line_height.below_minimum';

export function evaluateLineHeight(
  entries: TypographyEntry[],
  roles: Map<string, InferredRole>,
  config: TypographyRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    const role = roles.get(entry.nodeId) ?? 'body';
    if (role !== 'body' && role !== 'label') {
      continue;
    }

    const ratio = getLineHeightRatio(entry);
    if (ratio === undefined) {
      continue;
    }

    if (ratio < config.minimumLineHeightRatio) {
      findings.push(
        createTypographyFinding({
          ruleId: BELOW_MINIMUM_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Insufficient line height',
          description: `Text "${entry.name}" has a line height ratio of ${ratio.toFixed(2)}, below the ${config.minimumLineHeightRatio} minimum.`,
          reason: 'Adequate line height improves readability and reduces eye strain.',
          recommendation: `Increase line height to at least ${config.minimumLineHeightRatio}× the font size.`,
          impact: 'Tight line spacing makes paragraphs harder to read.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
