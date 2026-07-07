import type { ColorEntry } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ColorRuleConfig } from '../../types/color-rule.types';
import { normalizeHex } from '../../utils/color-normalization';
import { createColorFinding } from '../../utils/finding-factory';

const MIXED_VALUES_RULE = 'color.consistency.mixed_values';

export function evaluateConsistency(
  entries: ColorEntry[],
  config: ColorRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const byUsage = new Map<string, ColorEntry[]>();

  for (const entry of entries) {
    if (!entry.color) {
      continue;
    }
    const group = byUsage.get(entry.usage) ?? [];
    group.push(entry);
    byUsage.set(entry.usage, group);
  }

  for (const [usage, group] of byUsage) {
    const hexValues = new Set(group.map((entry) => normalizeHex(entry.color!.hex)));

    if (hexValues.size <= 1) {
      continue;
    }

    for (const entry of group) {
      findings.push(
        createColorFinding({
          ruleId: MIXED_VALUES_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Inconsistent color values',
          description: `Multiple color values used for ${usage} within the frame (${entry.color?.hex}).`,
          reason: `Consistent ${usage} colors improve visual cohesion and brand recognition.`,
          recommendation: `Standardize on a single color for all ${usage} elements.`,
          impact: 'Mixed colors within the same usage type reduce design consistency.',
          nodeId: entry.nodeId,
          name: entry.name,
        }),
      );
    }
  }

  return findings;
}
