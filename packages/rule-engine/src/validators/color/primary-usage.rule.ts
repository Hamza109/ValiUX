import type { ColorEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ColorRuleConfig } from '../../types/color-rule.types';
import { isColorInPalette } from '../../utils/color-normalization';
import { createColorFinding } from '../../utils/finding-factory';

const PRIMARY_OVERUSE_RULE = 'color.primary.overuse';
const PRIMARY_UNDERUSE_RULE = 'color.primary.underuse';

export function evaluatePrimaryUsage(
  entries: ColorEntry[],
  config: ColorRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const coloredEntries = entries.filter((entry) => entry.color);

  if (coloredEntries.length === 0) {
    return findings;
  }

  const primaryCount = coloredEntries.filter((entry) =>
    isColorInPalette(entry.color, config.primaryPalette),
  ).length;
  const primaryPercent = (primaryCount / coloredEntries.length) * 100;

  if (primaryPercent > config.maxPrimaryUsagePercent) {
    for (const entry of coloredEntries.filter((e) => isColorInPalette(e.color, config.primaryPalette))) {
      findings.push(
        createColorFinding({
          ruleId: PRIMARY_OVERUSE_RULE,
          ruleSetVersion: config.version,
          severity: 'low',
          title: 'Primary color overuse',
          description: `Primary palette colors appear on ${primaryPercent.toFixed(0)}% of color elements, exceeding the ${config.maxPrimaryUsagePercent}% maximum.`,
          reason: 'Overusing primary brand colors dilutes visual hierarchy and emphasis.',
          recommendation: 'Reserve primary colors for key actions and focal elements.',
          impact: 'Excessive primary color usage weakens call-to-action emphasis.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  if (primaryPercent < config.minPrimaryUsagePercent && coloredEntries.length >= 3) {
    findings.push(
      createColorFinding({
        ruleId: PRIMARY_UNDERUSE_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Primary color underuse',
        description: `Primary palette colors appear on only ${primaryPercent.toFixed(0)}% of color elements, below the ${config.minPrimaryUsagePercent}% minimum.`,
        reason: 'Primary brand colors should be present enough to establish brand identity.',
        recommendation: 'Apply primary palette colors to key UI elements such as CTAs and headings.',
        impact: 'Insufficient primary color presence may weaken brand recognition.',
        nodeId: coloredEntries[0].nodeId,
        name: coloredEntries[0].name,
      }),
    );
  }

  return findings;
}
