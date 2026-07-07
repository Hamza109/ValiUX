/**
 * Variables and components extraction types (US-015).
 *
 * US-015 owns variable bindings, component instances, and component definitions.
 * US-013 owns layout constraints — join `LayoutEntry` by `nodeId` when needed.
 * US-014 owns media metadata — join `MediaEntry` by `nodeId` when needed.
 *
 * Out of scope for this module:
 * - Layout/auto-layout extraction (US-013)
 * - Media/image/icon extraction (US-014)
 * - Consistency rule evaluation (US-029)
 * - Component classification (US-016–US-018)
 * - File-level Figma Variables API (optional US-035 enrichment — OQ-01)
 * - Async worker orchestration (US-035)
 */

export interface VariableBindingEntry {
  nodeId: string;
  propertyPath: string;
  variableId: string;
  /** Present when Figma node JSON embeds a resolved value alongside the binding. */
  resolvedValue?: unknown;
  collectionId?: string;
}

export type ComponentPropertyOverrideType =
  | 'BOOLEAN'
  | 'TEXT'
  | 'INSTANCE_SWAP'
  | 'VARIANT'
  | string;

export interface ComponentPropertyOverride {
  propertyName: string;
  type: ComponentPropertyOverrideType;
  value: string | boolean | number;
}

export interface ComponentInstanceEntry {
  instanceNodeId: string;
  name: string;
  componentId: string;
  parentNodeId: string | null;
  overrides: ComponentPropertyOverride[];
}

export type ComponentDefinitionNodeType = 'COMPONENT' | 'COMPONENT_SET';

export interface ComponentDefinitionEntry {
  componentNodeId: string;
  name: string;
  nodeType: ComponentDefinitionNodeType;
  key?: string;
  description?: string;
  /** Set when this definition is a variant child of a COMPONENT_SET (OQ-03). */
  variantSetNodeId?: string;
}

export interface VariablesComponentsDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  bindings: VariableBindingEntry[];
  instances: ComponentInstanceEntry[];
  definitions: ComponentDefinitionEntry[];
  extractedAt: string;
}
