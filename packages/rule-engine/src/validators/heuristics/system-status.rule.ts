import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { HeuristicRuleConfig } from '../../types/heuristic-rule.types';
import { countDataChildren, hasEmptyStatePattern } from '../../utils/empty-state-detect';
import { createHeuristicFinding } from '../../utils/finding-factory';
import { collectAllClassifiedComponents } from '../../utils/section-group';

const EMPTY_STATE_MISSING_RULE = 'heuristics.system_status.empty_state_missing';

const DATA_CONTAINER_TYPES = new Set(['list', 'table']);

export function evaluateSystemStatus(
  classification: ComponentClassificationDataset,
  typography: TypographyDataset | undefined,
  hierarchy: DesignHierarchy | undefined,
  config: HeuristicRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];
  const containers = collectAllClassifiedComponents(classification).filter((component) =>
    DATA_CONTAINER_TYPES.has(component.componentType),
  );

  for (const container of containers) {
    const childCount = countDataChildren(container.nodeId, hierarchy);
    if (childCount > 0) {
      continue;
    }

    if (hasEmptyStatePattern(container.nodeId, config.emptyStatePatterns, hierarchy, typography)) {
      continue;
    }

    findings.push(
      createHeuristicFinding({
        ruleId: EMPTY_STATE_MISSING_RULE,
        ruleSetVersion: config.version,
        severity: 'low',
        title: 'Empty data container missing empty-state guidance',
        description: `"${container.name}" has no data rows and no empty-state messaging.`,
        reason: 'Empty lists and tables should communicate system status to users.',
        recommendation: 'Add empty-state copy or illustration when no data is available.',
        impact: 'Users may not know whether content is loading, missing, or intentionally blank.',
        nodeId: container.nodeId,
        name: container.name,
      }),
    );
  }

  return findings;
}
