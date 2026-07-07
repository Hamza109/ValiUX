import { classifyInteractiveComponents } from '../interactive.classifier';
import { classifyNavigationComponents } from '../navigation.classifier';
import { classifyContentComponents } from '../content.classifier';
import type {
  ComponentClassificationInput,
  ComponentClassificationResult,
} from '../types/component-classification.types';

/**
 * Composer — chains US-016 interactive + US-017 navigation + US-018 content slices.
 */
export function classifyComponents(
  input: ComponentClassificationInput,
): ComponentClassificationResult {
  const interactive = classifyInteractiveComponents(input.interactive);
  if (!interactive.success) {
    return { success: false, error: interactive.error };
  }

  const navigation = classifyNavigationComponents(input.navigation);
  if (!navigation.success) {
    return { success: false, error: navigation.error };
  }

  const content = classifyContentComponents(input.content);
  if (!content.success) {
    return { success: false, error: content.error };
  }

  return {
    success: true,
    dataset: {
      interactive: interactive.dataset,
      navigation: navigation.dataset,
      content: content.dataset,
    },
  };
}
