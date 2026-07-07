export { extractHierarchy } from './extractors/hierarchy.extractor';
export { extractTypography } from './extractors/typography.extractor';
export { extractColors } from './extractors/color.extractor';
export { extractLayout } from './extractors/layout.extractor';
export { extractMedia, deriveHasConstraints } from './extractors/media.extractor';
export { extractVariablesAndComponents } from './extractors/variables-components.extractor';
export { extractDesign, extractDesignFromFigmaResponse } from './extractors/design.extractor';
export { mapFigmaTextNodeToEntry } from './mappers/figma-text-style.mapper';
export {
  normalizeFigmaColor,
  mapFigmaSolidPaint,
  mapNonSolidPaint,
  computePaintAlpha,
} from './mappers/figma-paint.mapper';
export { mapFigmaLayoutNode } from './mappers/figma-layout.mapper';
export { mapFigmaMediaNode } from './mappers/figma-media.mapper';
export { mapFigmaBoundVariables } from './mappers/figma-bound-variables.mapper';
export {
  mapFigmaComponentInstance,
  mapFigmaComponentDefinition,
} from './mappers/figma-component.mapper';
export { resolveContrastPairs } from './resolvers/contrast-pair.resolver';
export { toExtractionInput } from './adapters/figma-node.adapter';
export type { FigmaNodesResponse } from './adapters/figma-node.adapter';

export type {
  DesignHierarchy,
  HierarchyNode,
  HierarchyNodeType,
} from './types/hierarchy.types';
export type {
  TypographyEntry,
  TypographyDataset,
  NormalizedLineHeight,
  LineHeightUnit,
} from './types/typography.types';
export type {
  TypographyExtractionInput,
  TypographyExtractionResult,
} from './types/typography-extraction.types';
export type {
  ColorValue,
  ColorEntry,
  ContrastPair,
  ColorDataset,
  ColorUsage,
  FigmaPaintType,
} from './types/color.types';
export type {
  ColorExtractionInput,
  ColorExtractionResult,
} from './types/color-extraction.types';
export type {
  LayoutEntry,
  LayoutConstraints,
  AutoLayoutProperties,
  LayoutDataset,
  LayoutMode,
  LayoutSizing,
  LayoutAlign,
  FigmaConstraintAxis,
} from './types/layout.types';
export type {
  LayoutExtractionInput,
  LayoutExtractionResult,
} from './types/layout-extraction.types';
export type {
  MediaEntry,
  MediaDataset,
  MediaKind,
  MediaExportSetting,
} from './types/media.types';
export type {
  MediaExtractionInput,
  MediaExtractionResult,
} from './types/media-extraction.types';
export type {
  VariableBindingEntry,
  ComponentInstanceEntry,
  ComponentDefinitionEntry,
  ComponentPropertyOverride,
  VariablesComponentsDataset,
  ComponentDefinitionNodeType,
  ComponentPropertyOverrideType,
} from './types/variables-components.types';
export type {
  VariablesComponentsExtractionInput,
  VariablesComponentsExtractionResult,
} from './types/variables-components-extraction.types';
export type {
  ExtractionInput,
  ExtractionResult,
  ExtractionError,
} from './types/extraction.types';
export type {
  FigmaNodeDocument,
  FigmaTextStyle,
  FigmaColor,
  FigmaPaint,
  FigmaAbsoluteBoundingBox,
  FigmaLayoutConstraints,
  FigmaLayoutMode,
  FigmaExportSetting,
  FigmaVariableAlias,
  FigmaBoundVariables,
  FigmaComponentProperties,
  FigmaComponentPropertyValue,
  FigmaComponentNodeType,
} from './types/figma-node.types';
export type {
  DesignExtractionInput,
  DesignExtractionResult,
} from './extractors/design.extractor';

export {
  EXTRACTION_ROOT_NOT_FOUND,
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_EMPTY_DOCUMENT,
} from './errors/extraction-error.codes';

export { normalizeNodeId } from './utils/normalize-node-id';
