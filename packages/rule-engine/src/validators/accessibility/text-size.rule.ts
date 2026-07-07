import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { AccessibilityRuleConfig } from '../../types/accessibility-rule.types';
import { inferTextRoles } from '../../utils/role-inference';
import { createAccessibilityFinding } from '../../utils/finding-factory';

const BELOW_MINIMUM_RULE = 'accessibility.text_size.below_minimum';

export function evaluateTextSize(
  typography: TypographyDataset,
  config: AccessibilityRuleConfig,
  hierarchy?: import('@ux-validator/design-extractor').DesignHierarchy,
): RuleFinding[] {
  const excludedRoles = new Set(config.excludedTypographyRoles);
  const roleByNodeId = inferTextRoles(typography.entries, hierarchy);
  const findings: RuleFinding[] = [];

  for (const entry of typography.entries) {
    const role = roleByNodeId.get(entry.nodeId) ?? 'body';

    if (excludedRoles.has(role)) {
      continue;
    }

    if (typeof entry.fontSize !== 'number') {
      continue;
    }

    if (entry.fontSize >= config.minBodyTextSizePx) {
      continue;
    }

    findings.push(
      createAccessibilityFinding({
        ruleId: BELOW_MINIMUM_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Body text below minimum readable size',
        description: `Text size is ${entry.fontSize}px, below the ${config.minBodyTextSizePx}px accessibility minimum for readable body content.`,
        reason: 'Text smaller than the minimum readable size reduces legibility for many users.',
        recommendation: `Increase text size to at least ${config.minBodyTextSizePx}px for body content.`,
        impact: 'Users with low vision may be unable to read the content comfortably.',
        nodeId: entry.nodeId,
        name: entry.name,
      }),
    );
  }

  return findings;
}
