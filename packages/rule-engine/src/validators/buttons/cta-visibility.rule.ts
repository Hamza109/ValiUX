import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { ColorDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ButtonRuleConfig } from '../../types/button-rule.types';
import { contrastRatio } from '../../utils/contrast-ratio';
import { createButtonFinding } from '../../utils/finding-factory';

const LOW_VISIBILITY_RULE = 'buttons.cta.low_visibility';

function getFillColor(nodeId: string, colors: ColorDataset) {
  return colors.entries.find((entry) => entry.nodeId === nodeId && entry.usage === 'fill')?.color;
}

function getBackgroundColor(nodeId: string, parentNodeId: string | null, colors: ColorDataset) {
  const parentFill = parentNodeId
    ? colors.entries.find((entry) => entry.nodeId === parentNodeId && entry.usage === 'fill')?.color
    : undefined;

  if (parentFill) {
    return parentFill;
  }

  return colors.entries.find((entry) => entry.usage === 'background')?.color;
}

export function evaluateCtaVisibility(
  components: ClassifiedComponent[],
  colors: ColorDataset | undefined,
  config: ButtonRuleConfig,
): RuleFinding[] {
  if (!colors) {
    return [];
  }

  const findings: RuleFinding[] = [];

  for (const component of components) {
    if (component.componentType !== 'button') {
      continue;
    }

    const fill = getFillColor(component.nodeId, colors);
    const background = getBackgroundColor(component.nodeId, component.parentNodeId, colors);

    if (!fill || !background) {
      continue;
    }

    const ratio = contrastRatio(fill, background);
    if (ratio >= config.ctaMinContrastRatio) {
      continue;
    }

    findings.push(
      createButtonFinding({
        ruleId: LOW_VISIBILITY_RULE,
        ruleSetVersion: config.version,
        severity: 'high',
        title: 'CTA has low visibility',
        description: `Button "${component.name}" contrast ratio is ${ratio.toFixed(2)}:1, below the ${config.ctaMinContrastRatio}:1 CTA visibility minimum.`,
        reason: 'Low-contrast buttons are hard to notice and may fail CTA visibility expectations.',
        recommendation: 'Increase button fill contrast against its immediate background.',
        impact: 'Primary actions may be missed by users scanning the interface.',
        nodeId: component.nodeId,
        name: component.name,
      }),
    );
  }

  return findings;
}
