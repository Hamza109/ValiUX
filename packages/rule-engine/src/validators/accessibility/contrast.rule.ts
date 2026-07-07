import type { ContrastPair } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { AccessibilityRuleConfig } from '../../types/accessibility-rule.types';
import { contrastRatio } from '../../utils/contrast-ratio';
import { createAccessibilityFinding } from '../../utils/finding-factory';

const BELOW_WCAG_AA_RULE = 'accessibility.contrast.below_wcag_aa';

export function evaluateAccessibilityContrast(
  contrastPairs: ContrastPair[],
  config: AccessibilityRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const pair of contrastPairs) {
    const ratio = contrastRatio(pair.foregroundColor, pair.backgroundColor);

    if (ratio >= config.wcagAaNormalTextRatio) {
      continue;
    }

    findings.push(
      createAccessibilityFinding({
        ruleId: BELOW_WCAG_AA_RULE,
        ruleSetVersion: config.version,
        severity: 'high',
        title: 'Insufficient text contrast for accessibility',
        description: `Text contrast ratio is ${ratio.toFixed(2)}:1, below the WCAG AA minimum of ${config.wcagAaNormalTextRatio}:1.`,
        reason:
          'Low contrast between text and background fails accessibility requirements for readable content.',
        recommendation: `Increase contrast to at least ${config.wcagAaNormalTextRatio}:1 by darkening text or lightening the background.`,
        impact: 'Users with visual impairments may be unable to read the text.',
        nodeId: pair.textNodeId,
        name: pair.pairId,
      }),
    );
  }

  return findings;
}
