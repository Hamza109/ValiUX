import type { ClassifiedComponent } from '@ux-validator/component-classifier';
import type { DesignHierarchy, TypographyDataset } from '@ux-validator/design-extractor';
import type { RuleFinding } from '../../types/rule-finding.types';
import type { ContentRuleConfig } from '../../types/content-rule.types';
import { getVisibleLabelText, hasVisibleLabel } from '../../utils/label-associate';
import { normalizedTextLength } from '../../utils/placeholder-match';
import { createContentFinding } from '../../utils/finding-factory';

const LABEL_MISSING_RULE = 'content.clarity.label_missing';
const LABEL_TOO_SHORT_RULE = 'content.clarity.label_too_short';

const INTERACTIVE_LABEL_TARGETS = new Set(['button', 'input_field']);

function isLabelTarget(component: ClassifiedComponent): boolean {
  return INTERACTIVE_LABEL_TARGETS.has(component.componentType);
}

export function evaluateLabelClarity(
  components: ClassifiedComponent[],
  hierarchy: DesignHierarchy | undefined,
  typography: TypographyDataset | undefined,
  config: ContentRuleConfig,
): RuleFinding[] {
  const findings: RuleFinding[] = [];

  for (const component of components) {
    if (!isLabelTarget(component)) {
      continue;
    }

    if (!hasVisibleLabel(component.nodeId, hierarchy, typography)) {
      findings.push(
        createContentFinding({
          ruleId: LABEL_MISSING_RULE,
          ruleSetVersion: config.version,
          severity: 'high',
          title: 'Interactive element missing visible label',
          description: `"${component.name}" does not have visible text content that users can read.`,
          reason: 'Interactive controls without visible labels are difficult to understand.',
          recommendation: 'Add descriptive visible text to the control or an associated text label.',
          impact: 'Users may not understand what the control does without a readable label.',
          nodeId: component.nodeId,
          name: component.name,
        }),
      );
      continue;
    }

    const labelText = getVisibleLabelText(component.nodeId, hierarchy, typography);
    if (!labelText) {
      continue;
    }

    if (normalizedTextLength(labelText) < config.minLabelLength) {
      findings.push(
        createContentFinding({
          ruleId: LABEL_TOO_SHORT_RULE,
          ruleSetVersion: config.version,
          severity: 'medium',
          title: 'Label text is too short',
          description: `Label "${labelText}" on "${component.name}" is shorter than the ${config.minLabelLength}-character minimum.`,
          reason: 'Overly terse labels often fail to communicate purpose clearly.',
          recommendation: 'Use a more descriptive label that explains the action or field.',
          impact: 'Users may misinterpret terse labels like single-letter buttons.',
          nodeId: component.nodeId,
          name: component.name,
        }),
      );
    }
  }

  return findings;
}
