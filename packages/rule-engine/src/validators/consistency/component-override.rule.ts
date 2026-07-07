import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ConsistencyRuleConfig } from '../../types/consistency-rule.types';
import { valuesAreDifferent } from '../../utils/compare-application';
import { createConsistencyFinding } from '../../utils/finding-factory';
import { groupInstancesByComponentId } from '../../utils/join-bindings-to-instances';

const OVERRIDE_DRIFT_RULE = 'consistency.component.override_drift';

function isVariantOverride(
  type: string,
  config: ConsistencyRuleConfig,
): boolean {
  return config.variantOverrideTypes.includes(type);
}

export function evaluateComponentOverrideDrift(
  variablesComponents: VariablesComponentsDataset | undefined,
  config: ConsistencyRuleConfig,
): RuleFinding[] {
  if (!variablesComponents) {
    return [];
  }

  const findings: RuleFinding[] = [];
  const groups = groupInstancesByComponentId(variablesComponents.instances);

  for (const [componentId, instances] of groups.entries()) {
    if (instances.length < config.minInstancesForComparison) {
      continue;
    }

    const baseline = instances[0];
    const comparableOverrides = baseline.overrides.filter(
      (override) => !isVariantOverride(override.type, config),
    );

    for (const override of comparableOverrides) {
      const hasConflict = instances.slice(1).some((instance) => {
        const match = instance.overrides.find(
          (candidate) => candidate.propertyName === override.propertyName,
        );
        return match ? valuesAreDifferent(match.value, override.value) : false;
      });

      if (!hasConflict) {
        continue;
      }

      const conflictInstance =
        instances.find((instance) => {
          const match = instance.overrides.find(
            (candidate) => candidate.propertyName === override.propertyName,
          );
          return match ? valuesAreDifferent(match.value, override.value) : false;
        }) ?? baseline;

      findings.push(
        createConsistencyFinding({
          ruleId: OVERRIDE_DRIFT_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Component override drift detected',
          description: `Instances of "${baseline.name}" (${componentId}) disagree on "${override.propertyName}".`,
          reason: 'Non-variant overrides should remain consistent across instances of the same master.',
          recommendation: 'Reset overrides or align property values across instances.',
          impact: 'Override drift can break design-system predictability across reused components.',
          nodeId: conflictInstance.instanceNodeId,
          name: conflictInstance.name,
        }),
      );
      break;
    }
  }

  return findings;
}
