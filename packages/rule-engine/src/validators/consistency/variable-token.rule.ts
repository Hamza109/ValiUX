import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ConsistencyRuleConfig } from '../../types/consistency-rule.types';
import { createConsistencyFinding } from '../../utils/finding-factory';
import {
  buildClassifiedComponentIndex,
  groupByComponentType,
} from '../../utils/group-by-component-type';
import {
  joinBindingsToInstances,
  resolvedValueKey,
} from '../../utils/join-bindings-to-instances';

const TOKEN_MISMATCH_RULE = 'consistency.variable.token_mismatch';

export function evaluateVariableTokenMismatch(
  variablesComponents: VariablesComponentsDataset | undefined,
  classification: ComponentClassificationDataset | undefined,
  config: ConsistencyRuleConfig,
): RuleFinding[] {
  if (!variablesComponents || !classification) {
    return [];
  }

  const classifiedIndex = buildClassifiedComponentIndex(classification);
  const contexts = joinBindingsToInstances(
    variablesComponents.bindings,
    variablesComponents.instances,
    classifiedIndex,
  );
  const groups = groupByComponentType(
    [...classifiedIndex.values()],
    config.minInstancesForComparison,
  );
  const findings: RuleFinding[] = [];

  for (const group of groups) {
    const nodeIds = new Set(group.components.map((component) => component.nodeId));
    const groupContexts = contexts.filter(
      (context) => context.componentType === group.componentType && nodeIds.has(context.nodeId),
    );

    const bindingsByPath = new Map<string, typeof groupContexts>();
    for (const context of groupContexts) {
      for (const binding of context.bindings) {
        const key = binding.propertyPath;
        const bucket = bindingsByPath.get(key) ?? [];
        bucket.push({
          ...context,
          bindings: [binding],
        });
        bindingsByPath.set(key, bucket);
      }
    }

    for (const [propertyPath, pathContexts] of bindingsByPath.entries()) {
      const resolvedKeys = new Map<string, string[]>();

      for (const context of pathContexts) {
        const binding = context.bindings[0];
        const resolvedKey =
          resolvedValueKey(binding.resolvedValue) ?? `unresolved:${binding.variableId}`;
        const nodes = resolvedKeys.get(resolvedKey) ?? [];
        nodes.push(context.nodeId);
        resolvedKeys.set(resolvedKey, nodes);
      }

      if (resolvedKeys.size <= 1) {
        continue;
      }

      const anchorNodeId = pathContexts[1]?.nodeId ?? pathContexts[0].nodeId;
      const anchorName =
        group.components.find((component) => component.nodeId === anchorNodeId)?.name ??
        anchorNodeId;

      findings.push(
        createConsistencyFinding({
          ruleId: TOKEN_MISMATCH_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Variable token mismatch across instances',
          description: `${group.componentType} instances bind "${propertyPath}" to different token values.`,
          reason: 'Same component types should resolve design tokens consistently across instances.',
          recommendation: 'Align variable bindings to the same design token for this property path.',
          impact: 'Token drift reduces design-system consistency and complicates maintenance.',
          nodeId: anchorNodeId,
          name: anchorName,
        }),
      );
    }
  }

  return findings;
}
