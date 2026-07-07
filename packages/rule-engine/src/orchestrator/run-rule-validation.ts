import { RULE_VALIDATION_NO_DATASETS } from '../types/rule-error.codes';
import type { RuleFinding } from '../types/rule-finding.types';
import type { RuleValidationInput, RuleValidationResult } from '../types/rule-validation.types';
import { runAccessibilityRules } from '../validators/accessibility/accessibility.validator';
import { runButtonRules } from '../validators/buttons/buttons.validator';
import { runColorRules } from '../validators/color/color.validator';
import { runFormRules } from '../validators/forms/forms.validator';
import { runLayoutRules } from '../validators/layout/layout.validator';
import { runSpacingRules } from '../validators/spacing/spacing.validator';
import { runNavigationRules } from '../validators/navigation/navigation.validator';
import { runVisualHierarchyRules } from '../validators/visual-hierarchy/visual-hierarchy.validator';
import { runContentRules } from '../validators/content/content.validator';
import { runConsistencyRules } from '../validators/consistency/consistency.validator';
import { runHeuristicRules } from '../validators/heuristics/heuristics.validator';
import { runTypographyRules } from '../validators/typography/typography.validator';

function mergeRuleSetVersions(versions: string[]): string | undefined {
  const unique = [...new Set(versions.filter(Boolean))];
  return unique.length > 0 ? unique.join(',') : undefined;
}

function hasAnyDataset(input: RuleValidationInput): boolean {
  return Boolean(input.typography || input.colors || input.layout || input.classification);
}

export function runRuleValidation(input: RuleValidationInput): RuleValidationResult {
  if (!hasAnyDataset(input)) {
    return {
      success: false,
      errorCode: RULE_VALIDATION_NO_DATASETS,
      errorMessage:
        'At least one of typography, colors, layout, or classification dataset is required for rule validation',
    };
  }

  const findings: RuleFinding[] = [];
  const ruleSetVersions: string[] = [];

  if (input.typography) {
    const typographyResult = runTypographyRules({
      typography: input.typography,
      hierarchy: input.hierarchy,
    });

    if (!typographyResult.success) {
      return typographyResult;
    }

    findings.push(...typographyResult.findings);
    ruleSetVersions.push(typographyResult.ruleSetVersion);
  }

  if (input.colors) {
    const colorResult = runColorRules({ colors: input.colors });

    if (!colorResult.success) {
      return colorResult;
    }

    findings.push(...colorResult.findings);
    ruleSetVersions.push(colorResult.ruleSetVersion);
  }

  if (input.layout) {
    const layoutResult = runLayoutRules({ layout: input.layout });

    if (!layoutResult.success) {
      return layoutResult;
    }

    findings.push(...layoutResult.findings);
    ruleSetVersions.push(layoutResult.ruleSetVersion);

    const spacingResult = runSpacingRules({ layout: input.layout });

    if (!spacingResult.success) {
      return spacingResult;
    }

    findings.push(...spacingResult.findings);
    ruleSetVersions.push(spacingResult.ruleSetVersion);
  }

  const hasAccessibilityInput = Boolean(
    input.colors?.contrastPairs?.length ||
      input.typography?.entries?.length ||
      input.classification?.interactive?.classifiedComponents?.length,
  );

  if (hasAccessibilityInput) {
    const accessibilityResult = runAccessibilityRules({
      colors: input.colors,
      typography: input.typography,
      layout: input.layout,
      hierarchy: input.hierarchy,
      classification: input.classification,
    });

    if (!accessibilityResult.success) {
      return accessibilityResult;
    }

    findings.push(...accessibilityResult.findings);
    ruleSetVersions.push(accessibilityResult.ruleSetVersion);
  }

  const hasFormInput = Boolean(
    input.classification?.interactive.classifiedComponents.some(
      (component) => component.componentType === 'input_field',
    ),
  );

  if (hasFormInput) {
    const formResult = runFormRules({
      classification: input.classification,
      hierarchy: input.hierarchy,
      typography: input.typography,
      variablesComponents: input.variablesComponents,
    });

    if (!formResult.success) {
      return formResult;
    }

    findings.push(...formResult.findings);
    ruleSetVersions.push(formResult.ruleSetVersion);
  }

  const hasButtonInput = Boolean(
    input.classification?.interactive.classifiedComponents.some(
      (component) => component.componentType === 'button',
    ),
  );

  if (hasButtonInput) {
    const buttonResult = runButtonRules({
      classification: input.classification,
      layout: input.layout,
      colors: input.colors,
      variablesComponents: input.variablesComponents,
    });

    if (!buttonResult.success) {
      return buttonResult;
    }

    findings.push(...buttonResult.findings);
    ruleSetVersions.push(buttonResult.ruleSetVersion);
  }

  const hasNavigationInput = Boolean(
    input.classification?.navigation.classifiedComponents.some((component) =>
      ['nav_bar', 'menu', 'tab'].includes(component.componentType),
    ),
  );

  if (hasNavigationInput) {
    const navigationResult = runNavigationRules({
      classification: input.classification,
      layout: input.layout,
      hierarchy: input.hierarchy,
      typography: input.typography,
      variablesComponents: input.variablesComponents,
    });

    if (!navigationResult.success) {
      return navigationResult;
    }

    findings.push(...navigationResult.findings);
    ruleSetVersions.push(navigationResult.ruleSetVersion);
  }

  const hasVisualHierarchyInput = Boolean(input.typography || input.layout);

  if (hasVisualHierarchyInput) {
    const visualHierarchyResult = runVisualHierarchyRules({
      typography: input.typography,
      layout: input.layout,
      hierarchy: input.hierarchy,
      classification: input.classification,
      colors: input.colors,
    });

    if (!visualHierarchyResult.success) {
      return visualHierarchyResult;
    }

    findings.push(...visualHierarchyResult.findings);
    ruleSetVersions.push(visualHierarchyResult.ruleSetVersion);
  }

  if (input.typography) {
    const contentResult = runContentRules({
      typography: input.typography,
      hierarchy: input.hierarchy,
      classification: input.classification,
      layout: input.layout,
    });

    if (!contentResult.success) {
      return contentResult;
    }

    findings.push(...contentResult.findings);
    ruleSetVersions.push(contentResult.ruleSetVersion);
  }

  const hasConsistencyInput = Boolean(input.variablesComponents && input.classification);

  if (hasConsistencyInput) {
    const consistencyResult = runConsistencyRules({
      variablesComponents: input.variablesComponents,
      classification: input.classification,
      typography: input.typography,
      colors: input.colors,
      layout: input.layout,
    });

    if (!consistencyResult.success) {
      return consistencyResult;
    }

    findings.push(...consistencyResult.findings);
    ruleSetVersions.push(consistencyResult.ruleSetVersion);
  }

  if (input.classification) {
    const heuristicResult = runHeuristicRules({
      classification: input.classification,
      typography: input.typography,
      colors: input.colors,
      layout: input.layout,
      hierarchy: input.hierarchy,
    });

    if (!heuristicResult.success) {
      return heuristicResult;
    }

    findings.push(...heuristicResult.findings);
    ruleSetVersions.push(heuristicResult.ruleSetVersion);
  }

  return {
    success: true,
    findings,
    ruleSetVersion: mergeRuleSetVersions(ruleSetVersions),
  };
}
