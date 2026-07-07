import type { VariablesComponentsDataset } from '@ux-validator/design-extractor';
import type { ButtonRuleConfig } from '../types/button-rule.types';
import type { FormRuleConfig } from '../types/form-rule.types';

function nameMatchesVariant(name: string, variantNames: string[]): boolean {
  const normalized = name.toLowerCase();
  return variantNames.some((variant) => normalized.includes(variant.toLowerCase()));
}

function collectVariantDefinitions(
  componentId: string,
  components: VariablesComponentsDataset,
): VariablesComponentsDataset['definitions'] {
  const definition = components.definitions.find((entry) => entry.componentNodeId === componentId);
  if (!definition) {
    return [];
  }

  if (definition.nodeType === 'COMPONENT_SET') {
    return components.definitions.filter(
      (entry) => entry.variantSetNodeId === definition.componentNodeId,
    );
  }

  if (definition.variantSetNodeId) {
    return components.definitions.filter(
      (entry) => entry.variantSetNodeId === definition.variantSetNodeId,
    );
  }

  return [definition];
}

export function hasVariantInSet(
  componentId: string | undefined,
  components: VariablesComponentsDataset | undefined,
  variantNames: string[],
): boolean {
  if (!componentId || !components) {
    return false;
  }

  const variants = collectVariantDefinitions(componentId, components);
  if (variants.length === 0) {
    const definition = components.definitions.find((entry) => entry.componentNodeId === componentId);
    return definition ? nameMatchesVariant(definition.name, variantNames) : false;
  }

  return variants.some((variant) => nameMatchesVariant(variant.name, variantNames));
}

export function hasDisabledVariant(
  componentId: string | undefined,
  components: VariablesComponentsDataset | undefined,
  config: ButtonRuleConfig,
): boolean {
  return hasVariantInSet(componentId, components, config.disabledVariantNames);
}

export function hasHoverVariant(
  componentId: string | undefined,
  components: VariablesComponentsDataset | undefined,
  config: ButtonRuleConfig,
): boolean {
  return hasVariantInSet(componentId, components, config.hoverVariantNames);
}

export function hasErrorVariant(
  componentId: string | undefined,
  components: VariablesComponentsDataset | undefined,
  config: FormRuleConfig,
): boolean {
  return hasVariantInSet(componentId, components, config.errorVariantNames);
}
