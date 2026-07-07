import type { DesignExtractionResult } from '@ux-validator/design-extractor';

import type {
  InteractiveClassificationInput,
  ClassificationError,
} from '../types/interactive-classification.types';
import type { NavigationClassificationInput } from '../types/navigation-classification.types';
import type { ContentClassificationInput } from '../types/content-classification.types';
import type { ComponentClassificationInput } from '../types/component-classification.types';
import {
  CLASSIFICATION_HIERARCHY_MISSING,
  CLASSIFICATION_ROOT_MISMATCH,
  CLASSIFICATION_VARIABLES_MISSING,
} from '../types/classification-error.codes';

type ProvenanceInput = {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  hierarchy: InteractiveClassificationInput['hierarchy'];
  variablesComponents: InteractiveClassificationInput['variablesComponents'];
};

function validateProvenanceInput(input: ProvenanceInput): ClassificationError | null {
  if (!input.hierarchy || input.hierarchy.nodes.length === 0) {
    return {
      code: CLASSIFICATION_HIERARCHY_MISSING,
      message: 'Hierarchy is missing or contains no nodes.',
    };
  }

  if (
    input.rootNodeId !== input.hierarchy.rootNodeId ||
    input.hierarchyRootNodeId !== input.hierarchy.rootNodeId
  ) {
    return {
      code: CLASSIFICATION_ROOT_MISMATCH,
      message: 'rootNodeId or hierarchyRootNodeId does not match hierarchy.rootNodeId.',
    };
  }

  if (!input.variablesComponents) {
    return {
      code: CLASSIFICATION_VARIABLES_MISSING,
      message: 'variablesComponents dataset is required for classification.',
    };
  }

  return null;
}

export function toInteractiveClassificationInput(
  extraction: Extract<DesignExtractionResult, { success: true }>,
): InteractiveClassificationInput {
  return {
    fileId: extraction.hierarchy.fileId,
    rootNodeId: extraction.variablesComponents.rootNodeId,
    hierarchyRootNodeId: extraction.hierarchy.rootNodeId,
    hierarchy: extraction.hierarchy,
    variablesComponents: extraction.variablesComponents,
    layout: extraction.layout,
    media: extraction.media,
  };
}

export function toNavigationClassificationInput(
  extraction: Extract<DesignExtractionResult, { success: true }>,
): NavigationClassificationInput {
  return {
    fileId: extraction.hierarchy.fileId,
    rootNodeId: extraction.variablesComponents.rootNodeId,
    hierarchyRootNodeId: extraction.hierarchy.rootNodeId,
    hierarchy: extraction.hierarchy,
    variablesComponents: extraction.variablesComponents,
    layout: extraction.layout,
  };
}

export function toContentClassificationInput(
  extraction: Extract<DesignExtractionResult, { success: true }>,
): ContentClassificationInput {
  return {
    fileId: extraction.hierarchy.fileId,
    rootNodeId: extraction.variablesComponents.rootNodeId,
    hierarchyRootNodeId: extraction.hierarchy.rootNodeId,
    hierarchy: extraction.hierarchy,
    variablesComponents: extraction.variablesComponents,
    media: extraction.media,
    layout: extraction.layout,
  };
}

export function toComponentClassificationInput(
  extraction: Extract<DesignExtractionResult, { success: true }>,
): ComponentClassificationInput {
  return {
    interactive: toInteractiveClassificationInput(extraction),
    navigation: toNavigationClassificationInput(extraction),
    content: toContentClassificationInput(extraction),
  };
}

export function validateInput(
  input: InteractiveClassificationInput,
): ClassificationError | null {
  return validateProvenanceInput(input);
}

export function validateNavigationInput(
  input: NavigationClassificationInput,
): ClassificationError | null {
  return validateProvenanceInput(input);
}

export function validateContentInput(
  input: ContentClassificationInput,
): ClassificationError | null {
  return validateProvenanceInput(input);
}
