import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { AccessibilityRuleConfig } from '../../types/accessibility-rule.types';
import { createAccessibilityFinding } from '../../utils/finding-factory';

const BELOW_MINIMUM_RULE = 'accessibility.touch_target.below_minimum';

const TOUCH_TARGET_TYPES = new Set<ClassifiedComponent['componentType']>(['button', 'input_field']);

function buildLayoutIndex(layout: LayoutDataset): Map<string, { width: number; height: number }> {
  const index = new Map<string, { width: number; height: number }>();

  for (const entry of layout.entries) {
    index.set(entry.nodeId, { width: entry.width, height: entry.height });
  }

  return index;
}

export function evaluateTouchTargets(
  classifiedComponents: ClassifiedComponent[],
  layout: LayoutDataset | undefined,
  config: AccessibilityRuleConfig,
): RuleFinding[] {
  if (!layout) {
    return [];
  }

  const layoutIndex = buildLayoutIndex(layout);
  const findings: RuleFinding[] = [];
  const minimum = config.minTouchTargetPx;

  for (const component of classifiedComponents) {
    if (!TOUCH_TARGET_TYPES.has(component.componentType)) {
      continue;
    }

    const dimensions = layoutIndex.get(component.nodeId);
    if (!dimensions) {
      continue;
    }

    const { width, height } = dimensions;
    if (width >= minimum && height >= minimum) {
      continue;
    }

    findings.push(
      createAccessibilityFinding({
        ruleId: BELOW_MINIMUM_RULE,
        ruleSetVersion: config.version,
        severity: 'high',
        title: 'Touch target below minimum size',
        description: `Interactive element measures ${width}×${height}px, below the ${minimum}×${minimum}px accessibility minimum.`,
        reason: 'Small touch targets are difficult to tap accurately on mobile and assistive devices.',
        recommendation: `Increase the interactive area to at least ${minimum}×${minimum}px while preserving visual design where possible.`,
        impact: 'Users with motor impairments or on touch devices may struggle to activate the control.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
