import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { isEmphasisHeading, isPrimaryActionName } from '../../utils/heuristic-emphasis-detect';
import {
  collectAllClassifiedComponents,
  groupComponentsBySection,
} from '../../utils/section-group';

const VISUAL_NOISE_RULE = 'heuristics.aesthetic.visual_noise';

export function evaluateAestheticMinimalism(
  classification: ComponentClassificationDataset,
  typography: TypographyDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: HeuristicRuleConfig,
): RuleFinding[] {
  const components = collectAllClassifiedComponents(classification);
  const findings: RuleFinding[] = [];

  for (const section of groupComponentsBySection(components, hierarchy)) {
    let emphasisCount = 0;

    for (const component of section.components) {
      if (component.componentType === 'button' && isPrimaryActionName(component.name)) {
        emphasisCount += 1;
      }
    }

    if (typography) {
      for (const entry of typography.entries) {
        if (entry.parentNodeId !== section.parentNodeId) {
          continue;
        }

        if (isEmphasisHeading(entry.name)) {
          emphasisCount += 1;
        }
      }
    }

    if (emphasisCount <= config.maxEmphasisElementsPerContainer) {
      continue;
    }

    const anchor = section.components[0] ?? {
      nodeId: section.parentNodeId,
      name: section.parentName,
    };

    findings.push(
      createHeuristicFinding({
        ruleId: VISUAL_NOISE_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Excessive competing emphasis in container',
        description: `Section "${section.parentName}" has ${emphasisCount} competing emphasis elements.`,
        reason: 'Too many emphasized elements create visual noise and weaken hierarchy.',
        recommendation: 'Reduce the number of headings and primary actions competing for attention.',
        impact: 'Users may struggle to identify the most important action or message.',
        nodeId: anchor.nodeId,
        name: anchor.name,
      }),
    );
  }

  return findings;
}
