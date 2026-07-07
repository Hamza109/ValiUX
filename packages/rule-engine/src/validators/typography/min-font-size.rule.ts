import type { TypographyEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { InferredRole, TypographyRuleConfig } from '../../types/typography-rule.types';
import { createTypographyFinding } from '../../utils/finding-factory';

const BODY_BELOW_THRESHOLD_RULE = 'typography.min_size.body_below_threshold';
const CAPTION_BELOW_THRESHOLD_RULE = 'typography.min_size.caption_below_threshold';

export function evaluateMinFontSize(
  entries: TypographyEntry[],
  roles: Map<string, InferredRole>,
  config: TypographyRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    if (typeof entry.fontSize !== 'number') {
      continue;
    }

    const role = roles.get(entry.nodeId) ?? 'body';

    if (role === 'body' && entry.fontSize < config.minimumBodyFontSizePx) {
      findings.push(
        createTypographyFinding({
          ruleId: BODY_BELOW_THRESHOLD_RULE,
          ruleSetVersion: config.version,
          severity: 'high',
          title: 'Body text below minimum size',
          description: `Body text "${entry.name}" is ${entry.fontSize}px, below the ${config.minimumBodyFontSizePx}px minimum.`,
          reason: 'Small body text reduces readability, especially on mobile devices.',
          recommendation: `Increase body font size to at least ${config.minimumBodyFontSizePx}px.`,
          impact: 'Users may struggle to read content, particularly those with visual impairments.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }

    if (role === 'caption' && entry.fontSize < config.minimumCaptionFontSizePx) {
      findings.push(
        createTypographyFinding({
          ruleId: CAPTION_BELOW_THRESHOLD_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Caption text below minimum size',
          description: `Caption text "${entry.name}" is ${entry.fontSize}px, below the ${config.minimumCaptionFontSizePx}px minimum.`,
          reason: 'Very small caption text may be illegible on standard displays.',
          recommendation: `Increase caption font size to at least ${config.minimumCaptionFontSizePx}px.`,
          impact: 'Caption content may be overlooked or unreadable.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
