import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { hasVisibleLabel } from '../../utils/label-associate';
import {
  collectAllClassifiedComponents,
  groupComponentsBySection,
} from '../../utils/section-group';

const ICON_ONLY_CLUSTER_RULE = 'heuristics.recognition.icon_only_cluster';

const INTERACTIVE_TYPES = new Set(['button', 'input_field']);

export function evaluateRecognition(
  classification: ComponentClassificationDataset,
  typography: TypographyDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: HeuristicRuleConfig,
): RuleFinding[] {
  const interactives = collectAllClassifiedComponents(classification).filter((component) =>
    INTERACTIVE_TYPES.has(component.componentType),
  );
  const findings: RuleFinding[] = [];

  for (const section of groupComponentsBySection(interactives, hierarchy)) {
    const iconOnly = section.components.filter(
      (component) => !hasVisibleLabel(component.nodeId, hierarchy, typography),
    );

    if (iconOnly.length < config.minIconOnlyClusterSize) {
      continue;
    }

    const anchor = iconOnly[0];
    findings.push(
      createHeuristicFinding({
        ruleId: ICON_ONLY_CLUSTER_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Icon-only control cluster detected',
        description: `Section "${section.parentName}" contains ${iconOnly.length} interactive controls without visible labels.`,
        reason: 'Clusters of icon-only controls rely on recall instead of recognition.',
        recommendation: 'Add text labels or tooltips to icon-only controls in dense toolbars.',
        impact: 'Users may not understand icon-only controls without memorizing meanings.',
        nodeId: anchor.nodeId,
        name: anchor.name,
      }),
    );
  }

  return findings;
}
