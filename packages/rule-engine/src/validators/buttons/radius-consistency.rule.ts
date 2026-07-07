import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ButtonRuleConfig } from '../../types/button-rule.types';
import { createButtonFinding } from '../../utils/finding-factory';
import { extractCornerRadius } from '../../utils/radius-extract';

const INCONSISTENT_RADIUS_RULE = 'buttons.radius.inconsistent';

export function evaluateRadiusConsistency(
  components: ClassifiedComponent[],
  layout: LayoutDataset | undefined,
  config: ButtonRuleConfig,
): RuleFinding[] {
  if (!layout) {
    return [];
  }

  const buttonRadii = components
    .filter((component) => component.componentType === 'button')
    .map((component) => ({
      component,
      radius: extractCornerRadius(component.nodeId, layout),
    }))
    .filter((entry): entry is { component: ClassifiedComponent; radius: number } =>
      typeof entry.radius === 'number',
    );

  if (buttonRadii.length < 2) {
    return [];
  }

  const baseline = buttonRadii[0].radius;
  const inconsistent = buttonRadii.filter(
    (entry) => Math.abs(entry.radius - baseline) > config.radiusTolerancePx,
  );

  if (inconsistent.length === 0) {
    return [];
  }

  return inconsistent.map(({ component, radius }) =>
    createButtonFinding({
      ruleId: INCONSISTENT_RADIUS_RULE,
      ruleSetVersion: config.version,
      severity: 'low',
      title: 'Inconsistent button corner radius',
      description: `Button "${component.name}" has corner radius ${radius}px, which differs from other buttons by more than ${config.radiusTolerancePx}px.`,
      reason: 'Inconsistent button radii reduce visual cohesion across CTAs.',
      recommendation: 'Align button corner radii to a shared design token.',
      impact: 'The interface may look visually inconsistent and less polished.',
      nodeId: component.nodeId,
      name: component.name,
    }),
  );
}
