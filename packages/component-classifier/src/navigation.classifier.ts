import { classifyCards } from './classifiers/card.classifier';
import { classifyDialogs } from './classifiers/dialog.classifier';
import { classifyMenus } from './classifiers/menu.classifier';
import { classifyModals } from './classifiers/modal.classifier';
import { classifyNavBars } from './classifiers/nav-bar.classifier';
import { classifyTabs } from './classifiers/tab.classifier';
import { resolveNavigationConflicts } from './resolvers/navigation-conflict.resolver';
import type { NavigationClassificationContext } from './types/classification-context.types';
import type {
  NavigationClassificationInput,
  NavigationClassificationResult,
} from './types/navigation-classification.types';
import {
  toNavigationClassificationInput,
  validateNavigationInput,
} from './adapters/extraction.adapter';
import { buildDefinitionByComponentId } from './utils/definition-lookup';
import { buildNodeById } from './utils/hierarchy-lookup';

function buildLayoutByNodeId(
  input: NavigationClassificationInput,
): Map<string, import('@ux-validator/design-extractor').LayoutEntry> {
  const map = new Map<string, import('@ux-validator/design-extractor').LayoutEntry>();
  if (!input.layout) {
    return map;
  }
  for (const entry of input.layout.entries) {
    map.set(entry.nodeId, entry);
  }
  return map;
}

function buildContext(input: NavigationClassificationInput): NavigationClassificationContext {
  return {
    hierarchy: input.hierarchy,
    nodeById: buildNodeById(input.hierarchy),
    definitionByComponentId: buildDefinitionByComponentId(
      input.variablesComponents.definitions,
    ),
    instances: input.variablesComponents.instances,
    layoutByNodeId: buildLayoutByNodeId(input),
  };
}

export function classifyNavigationComponents(
  input: NavigationClassificationInput,
): NavigationClassificationResult {
  try {
    const validationError = validateNavigationInput(input);
    if (validationError) {
      return { success: false, error: validationError };
    }

    const context = buildContext(input);
    const allSignals = [
      ...classifyNavBars(context),
      ...classifyMenus(context),
      ...classifyCards(context),
      ...classifyDialogs(context),
      ...classifyModals(context),
      ...classifyTabs(context),
    ];
    const classifiedComponents = resolveNavigationConflicts(allSignals);

    return {
      success: true,
      dataset: {
        fileId: input.fileId,
        rootNodeId: input.rootNodeId,
        hierarchyRootNodeId: input.hierarchyRootNodeId,
        classifiedComponents,
        classifiedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    return {
      success: false,
      error: {
        code: 'CLASSIFICATION_INTERNAL_ERROR',
        message: error instanceof Error ? error.message : 'Unknown classification error.',
      },
    };
  }
}

export { toNavigationClassificationInput };
