import type { TypographyEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { InferredRole, TypographyRuleConfig } from '../../types/typography-rule.types';
import { createTypographyFinding } from '../../utils/finding-factory';

const MIXED_FAMILIES_RULE = 'typography.consistency.mixed_families';

export function evaluateConsistency(
  entries: TypographyEntry[],
  roles: Map<string, InferredRole>,
  config: TypographyRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const byRole = new Map<InferredRole, TypographyEntry[]>();

  for (const entry of entries) {
    const role = roles.get(entry.nodeId) ?? 'body';
    const group = byRole.get(role) ?? [];
    group.push(entry);
    byRole.set(role, group);
  }

  for (const [role, group] of byRole) {
    const families = new Set(
      group.map((entry) => entry.fontFamily).filter((family): family is string => Boolean(family)),
    );

    if (families.size <= config.maxFontFamiliesPerRoleGroup) {
      continue;
    }

    for (const entry of group) {
      if (!entry.fontFamily) {
        continue;
      }

      findings.push(
        createTypographyFinding({
          ruleId: MIXED_FAMILIES_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Inconsistent font families',
          description: `Multiple font families used for ${role} text, including "${entry.fontFamily}".`,
          reason: `Consistent font families within the same role (${role}) improve visual cohesion.`,
          recommendation: `Standardize on a single font family for all ${role} text elements.`,
          impact: 'Mixed font families within the same role reduce design consistency and brand coherence.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
