import type { ContrastPair } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ColorRuleConfig } from '../../types/color-rule.types';
import { contrastRatio } from '../../utils/contrast-ratio';
import { createColorFinding } from '../../utils/finding-factory';

const BELOW_WCAG_AA_RULE = 'color.contrast.below_wcag_aa';

export function evaluateContrast(
  contrastPairs: ContrastPair[],
  config: ColorRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const pair of contrastPairs) {
    const ratio = contrastRatio(pair.foregroundColor, pair.backgroundColor);

    if (ratio >= config.wcagAaNormalTextRatio) {
      continue;
    }

    findings.push(
      createColorFinding({
        ruleId: BELOW_WCAG_AA_RULE,
        ruleSetVersion: config.version,
        severity: 'high',
        title: 'Insufficient color contrast',
        description: `Text contrast ratio is ${ratio.toFixed(2)}:1, below the WCAG AA minimum of ${config.wcagAaNormalTextRatio}:1.`,
        reason: 'Low contrast between text and background reduces readability and fails accessibility guidelines.',
        recommendation: `Increase contrast to at least ${config.wcagAaNormalTextRatio}:1 by darkening text or lightening the background.`,
        impact: 'Users with visual impairments may be unable to read the text.',
        nodeId: pair.textNodeId,
        name: pair.pairId,
      }),
    );
  }

  return findings;
}
