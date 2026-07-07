import type { ColorEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ColorRuleConfig } from '../../types/color-rule.types';
import { isColorInPalette } from '../../utils/color-normalization';
import { createColorFinding } from '../../utils/finding-factory';

const SECONDARY_MISAPPLIED_RULE = 'color.secondary.misapplied';
const BACKGROUND_USAGES = new Set(['background', 'fill']);

export function evaluateSecondaryUsage(
  entries: ColorEntry[],
  config: ColorRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const entry of entries) {
    if (!entry.color || !isColorInPalette(entry.color, config.secondaryPalette)) {
      continue;
    }

    if (BACKGROUND_USAGES.has(entry.usage)) {
      findings.push(
        createColorFinding({
          ruleId: SECONDARY_MISAPPLIED_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Secondary color misapplied',
          description: `Secondary palette color ${entry.color.hex} used as ${entry.usage} on "${entry.name}".`,
          reason: 'Secondary/accent colors should not dominate large surface areas.',
          recommendation: 'Use secondary colors for supporting text, borders, or subtle accents — not large backgrounds.',
          impact: 'Misapplied accent colors reduce visual hierarchy and may clash with primary branding.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
