import { classifyAlerts } from './classifiers/alert.classifier';
import { classifyAvatars } from './classifiers/avatar.classifier';
import { classifyBadges } from './classifiers/badge.classifier';
import { classifyChips } from './classifiers/chip.classifier';
import { classifyIcons } from './classifiers/icon.classifier';
import { classifyImages } from './classifiers/image.classifier';
import { classifyLists } from './classifiers/list.classifier';
import { classifyTables } from './classifiers/table.classifier';
import { resolveContentConflicts } from './resolvers/content-conflict.resolver';
import type { ContentClassificationContext } from './types/classification-context.types';
import type {
  ContentClassificationInput,
  ContentClassificationResult,
} from './types/content-classification.types';
import {
  toContentClassificationInput,
  validateContentInput,
} from './adapters/extraction.adapter';
import { buildDefinitionByComponentId } from './utils/definition-lookup';
import { buildNodeById } from './utils/hierarchy-lookup';

function buildLayoutByNodeId(
  input: ContentClassificationInput,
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

function buildMediaByNodeId(
  input: ContentClassificationInput,
): Map<string, import('@ux-validator/design-extractor').MediaEntry> {
  const map = new Map<string, import('@ux-validator/design-extractor').MediaEntry>();
  for (const entry of input.media.entries) {
    map.set(entry.nodeId, entry);
  }
  return map;
}

function buildContext(input: ContentClassificationInput): ContentClassificationContext {
  return {
    hierarchy: input.hierarchy,
    nodeById: buildNodeById(input.hierarchy),
    definitionByComponentId: buildDefinitionByComponentId(
      input.variablesComponents.definitions,
    ),
    instances: input.variablesComponents.instances,
    layoutByNodeId: buildLayoutByNodeId(input),
    mediaByNodeId: buildMediaByNodeId(input),
    media: input.media,
  };
}

export function classifyContentComponents(
  input: ContentClassificationInput,
): ContentClassificationResult {
  try {
    const validationError = validateContentInput(input);
    if (validationError) {
      return { success: false, error: validationError };
    }

    const context = buildContext(input);
    const allSignals = [
      ...classifyLists(context),
      ...classifyTables(context),
      ...classifyBadges(context),
      ...classifyChips(context),
      ...classifyAlerts(context),
      ...classifyAvatars(context),
      ...classifyImages(context),
      ...classifyIcons(context),
    ];
    const classifiedComponents = resolveContentConflicts(allSignals);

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

export { toContentClassificationInput };
