import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../errors/extraction-error.codes';
import { mapFigmaBoundVariables } from '../mappers/figma-bound-variables.mapper';
import {
  mapFigmaComponentDefinition,
  mapFigmaComponentInstance,
} from '../mappers/figma-component.mapper';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import type {
  ComponentDefinitionEntry,
  ComponentInstanceEntry,
  VariableBindingEntry,
  VariablesComponentsDataset,
} from '../types/variables-components.types';
import type {
  VariablesComponentsExtractionInput,
  VariablesComponentsExtractionResult,
} from '../types/variables-components-extraction.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function validateRootDocument(
  rootDocument: FigmaNodeDocument | null,
  normalizedRootNodeId: string,
): VariablesComponentsExtractionResult | null {
  if (!rootDocument) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Target node ${normalizedRootNodeId} was not found in the Figma response`,
        nodeId: normalizedRootNodeId,
      },
    };
  }

  if (!rootDocument.id || typeof rootDocument.id !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'Figma node is missing a valid id field',
        nodeId: rootDocument.id,
      },
    };
  }

  const rootNormalizedId = normalizeNodeId(rootDocument.id);
  if (rootNormalizedId !== normalizedRootNodeId) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Target node ${normalizedRootNodeId} was not found in the Figma response`,
        nodeId: normalizedRootNodeId,
      },
    };
  }

  return null;
}

function collectFromNode(
  node: FigmaNodeDocument,
  parentId: string | null,
  bindings: VariableBindingEntry[],
  instances: ComponentInstanceEntry[],
  definitions: ComponentDefinitionEntry[],
  variantSetNodeId?: string,
): void {
  bindings.push(...mapFigmaBoundVariables(node));

  const instanceEntry = mapFigmaComponentInstance(node, parentId);
  if (instanceEntry) {
    instances.push(instanceEntry);
  }

  const definitionEntry = mapFigmaComponentDefinition(node, variantSetNodeId);
  if (definitionEntry) {
    definitions.push(definitionEntry);
  }

  const normalizedId = normalizeNodeId(node.id);
  const children = node.children ?? [];
  const childVariantSetId = node.type === 'COMPONENT_SET' ? normalizedId : variantSetNodeId;

  for (const child of children) {
    collectFromNode(
      child,
      normalizedId,
      bindings,
      instances,
      definitions,
      childVariantSetId,
    );
  }
}

/**
 * Extracts variable bindings and component instances/definitions from a Figma subtree.
 *
 * OQ-01: MVP uses node-level `boundVariables` from the nodes API response only.
 * US-035 MAY optionally call `GET /v1/files/{file_key}/variables/local` to enrich
 * `VariableBindingEntry.resolvedValue` when bindings contain IDs without values.
 */
export function extractVariablesAndComponents(
  input: VariablesComponentsExtractionInput,
): VariablesComponentsExtractionResult {
  const { fileId, rootNodeId, rootDocument, hierarchy } = input;
  const normalizedRootNodeId = normalizeNodeId(rootNodeId);
  const normalizedHierarchyRootId = normalizeNodeId(hierarchy.rootNodeId);

  if (normalizedHierarchyRootId !== normalizedRootNodeId) {
    return {
      success: false,
      error: {
        code: EXTRACTION_ROOT_NOT_FOUND,
        message: `Hierarchy rootNodeId ${normalizedHierarchyRootId} does not match extraction rootNodeId ${normalizedRootNodeId}`,
        nodeId: normalizedRootNodeId,
      },
    };
  }

  const rootValidationError = validateRootDocument(rootDocument, normalizedRootNodeId);
  if (rootValidationError) {
    return rootValidationError;
  }

  const bindings: VariableBindingEntry[] = [];
  const instances: ComponentInstanceEntry[] = [];
  const definitions: ComponentDefinitionEntry[] = [];

  collectFromNode(rootDocument!, null, bindings, instances, definitions);

  const dataset: VariablesComponentsDataset = {
    fileId,
    rootNodeId: normalizedRootNodeId,
    hierarchyRootNodeId: normalizedHierarchyRootId,
    bindings,
    instances,
    definitions,
    extractedAt: new Date().toISOString(),
  };

  return { success: true, dataset };
}
