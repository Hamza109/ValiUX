/**
 * Figma node `boundVariables` → VariableBindingEntry mapping.
 *
 * | Figma signal                    | VariableBindingEntry field |
 * |---------------------------------|----------------------------|
 * | node.id                         | nodeId                     |
 * | boundVariables key              | propertyPath               |
 * | alias.id                        | variableId                 |
 * | alias (optional resolved)       | resolvedValue              |
 *
 * OQ-01: MVP reads subtree `boundVariables` from nodes API only.
 * US-035 MAY enrich via `GET /v1/files/{file_key}/variables/local`.
 */
import type { VariableBindingEntry } from '../types/variables-components.types';
import type {
  FigmaBoundVariables,
  FigmaNodeDocument,
  FigmaVariableAlias,
} from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function isVariableAlias(value: unknown): value is FigmaVariableAlias {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const alias = value as FigmaVariableAlias;
  return typeof alias.id === 'string' && alias.id.length > 0;
}

function extractResolvedValue(alias: FigmaVariableAlias): unknown | undefined {
  if (alias.resolvedValue !== undefined) {
    return alias.resolvedValue;
  }

  return undefined;
}

function extractCollectionId(alias: FigmaVariableAlias): string | undefined {
  return typeof alias.collectionId === 'string' ? alias.collectionId : undefined;
}

function mapAliasBinding(
  nodeId: string,
  propertyPath: string,
  alias: FigmaVariableAlias,
  index?: number,
): VariableBindingEntry {
  const path =
    index !== undefined ? `${propertyPath}[${index}]` : propertyPath;

  const entry: VariableBindingEntry = {
    nodeId,
    propertyPath: path,
    variableId: alias.id,
  };

  const resolvedValue = extractResolvedValue(alias);
  if (resolvedValue !== undefined) {
    entry.resolvedValue = resolvedValue;
  }

  const collectionId = extractCollectionId(alias);
  if (collectionId) {
    entry.collectionId = collectionId;
  }

  return entry;
}

function mapBoundVariableProperty(
  nodeId: string,
  propertyPath: string,
  value: FigmaVariableAlias | FigmaVariableAlias[] | undefined,
): VariableBindingEntry[] {
  if (!value) {
    return [];
  }

  if (Array.isArray(value)) {
    const entries: VariableBindingEntry[] = [];
    for (let index = 0; index < value.length; index++) {
      const alias = value[index];
      if (isVariableAlias(alias)) {
        entries.push(mapAliasBinding(nodeId, propertyPath, alias, index));
      }
    }
    return entries;
  }

  if (isVariableAlias(value)) {
    return [mapAliasBinding(nodeId, propertyPath, value)];
  }

  return [];
}

export function mapFigmaBoundVariables(
  node: FigmaNodeDocument,
): VariableBindingEntry[] {
  if (!node.id || typeof node.id !== 'string') {
    return [];
  }

  const boundVariables: FigmaBoundVariables | undefined = node.boundVariables;
  if (!boundVariables || typeof boundVariables !== 'object') {
    return [];
  }

  const nodeId = normalizeNodeId(node.id);
  const entries: VariableBindingEntry[] = [];

  for (const [propertyPath, value] of Object.entries(boundVariables)) {
    entries.push(...mapBoundVariableProperty(nodeId, propertyPath, value));
  }

  return entries;
}
