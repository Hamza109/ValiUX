import { classifyButtons } from './classifiers/button.classifier';
import {
  attachFormGroupIds,
  classifyFormContainers,
  resolveFormGroupings,
} from './classifiers/form-grouping.classifier';
import { classifyInputFields } from './classifiers/input-field.classifier';
import { resolveConflicts } from './resolvers/conflict.resolver';
import type { ClassificationContext } from './types/classification-context.types';
import type {
  InteractiveClassificationInput,
  InteractiveClassificationResult,
} from './types/interactive-classification.types';
import { validateInput } from './adapters/extraction.adapter';
import { buildDefinitionByComponentId } from './utils/definition-lookup';
import { buildNodeById } from './utils/hierarchy-lookup';

function buildContext(input: InteractiveClassificationInput): ClassificationContext {
  return {
    hierarchy: input.hierarchy,
    nodeById: buildNodeById(input.hierarchy),
    definitionByComponentId: buildDefinitionByComponentId(
      input.variablesComponents.definitions,
    ),
    instances: input.variablesComponents.instances,
  };
}

export function classifyInteractiveComponents(
  input: InteractiveClassificationInput,
): InteractiveClassificationResult {
  try {
    const validationError = validateInput(input);
    if (validationError) {
      return { success: false, error: validationError };
    }

    const context = buildContext(input);
    const buttonSignals = classifyButtons(context);
    const inputSignals = classifyInputFields(context);
    const classifiedComponents = resolveConflicts([...buttonSignals, ...inputSignals]);
    const withFormContainers = classifyFormContainers(
      classifiedComponents,
      input.hierarchy,
      context.definitionByComponentId,
      context.instances,
    );
    const formGroupings = resolveFormGroupings(withFormContainers, input.hierarchy);
    const finalComponents = attachFormGroupIds(withFormContainers, formGroupings);

    return {
      success: true,
      dataset: {
        fileId: input.fileId,
        rootNodeId: input.rootNodeId,
        hierarchyRootNodeId: input.hierarchyRootNodeId,
        classifiedComponents: finalComponents,
        formGroupings,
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
