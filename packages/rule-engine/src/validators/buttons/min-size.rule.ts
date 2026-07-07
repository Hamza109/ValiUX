import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ButtonRuleConfig } from '../../types/button-rule.types';
import { createButtonFinding } from '../../utils/finding-factory';

const BELOW_MINIMUM_RULE = 'buttons.size.below_minimum';

function buildLayoutIndex(layout: LayoutDataset): Map<string, { width: number; height: number }> {
  const index = new Map<string, { width: number; height: number }>();

  for (const entry of layout.entries) {
    index.set(entry.nodeId, { width: entry.width, height: entry.height });
  }

  return index;
}

export function evaluateButtonMinSize(
  components: ClassifiedComponent[],
  layout: LayoutDataset | undefined,
  config: ButtonRuleConfig,
): RuleFinding[] {
  if (!layout) {
    return [];
  }

  const layoutIndex = buildLayoutIndex(layout);
  const findings: RuleFinding[] = [];

  for (const component of components) {
    if (component.componentType !== 'button') {
      continue;
    }

    const dimensions = layoutIndex.get(component.nodeId);
    if (!dimensions) {
      continue;
    }

    const { width, height } = dimensions;
    if (width >= config.minButtonWidthPx && height >= config.minButtonHeightPx) {
      continue;
    }

    findings.push(
      createButtonFinding({
        ruleId: BELOW_MINIMUM_RULE,
        ruleSetVersion: config.version,
        severity: 'medium',
        title: 'Button below minimum size',
        description: `Button "${component.name}" measures ${width}×${height}px, below the ${config.minButtonWidthPx}×${config.minButtonHeightPx}px design minimum.`,
        reason: 'Buttons smaller than the design minimum reduce tap affordance and visual prominence.',
        recommendation: `Increase button dimensions to at least ${config.minButtonWidthPx}×${config.minButtonHeightPx}px.`,
        impact: 'CTAs may be overlooked or difficult to interact with.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
