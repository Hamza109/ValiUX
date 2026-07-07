export interface FigmaTextStyle {
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeightPx?: number;
  lineHeightPercentFontSize?: number;
  letterSpacing?: number;
  textAlignHorizontal?: string;
  textAlignVertical?: string;
  textDecoration?: string;
  textCase?: string;
}

export interface FigmaColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface FigmaExportSetting {
  suffix?: string;
  format?: string;
  constraint?: {
    type: string;
    value: number;
  };
}

export interface FigmaPaint {
  type: string;
  color?: FigmaColor;
  visible?: boolean;
  opacity?: number;
  imageRef?: string;
  scaleMode?: string;
}

export interface FigmaAbsoluteBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FigmaLayoutConstraints {
  horizontal: string;
  vertical: string;
}

export type FigmaLayoutMode = 'NONE' | 'HORIZONTAL' | 'VERTICAL';

export interface FigmaVariableAlias {
  type: 'VARIABLE_ALIAS' | string;
  id: string;
  /** Present when Figma embeds resolved values alongside the binding. */
  resolvedValue?: unknown;
  collectionId?: string;
}

/**
 * Node-level variable bindings from Figma REST API.
 * Keys are property paths (e.g. fills, strokes, characters).
 * Values are a single alias or an array of aliases for indexed properties.
 *
 * OQ-01 (US-015 spike): Present on nodes API when variables are bound in subtree.
 * File-level `GET /v1/files/{file_key}/variables/local` is optional US-035 enrichment
 * for resolving variable names/values when only IDs are present in bindings.
 */
export type FigmaBoundVariables = Record<
  string,
  FigmaVariableAlias | FigmaVariableAlias[] | undefined
>;

export type FigmaComponentPropertyType =
  | 'BOOLEAN'
  | 'TEXT'
  | 'INSTANCE_SWAP'
  | 'VARIANT'
  | string;

export interface FigmaComponentPropertyValue {
  type: FigmaComponentPropertyType;
  value?: string | boolean | number;
  boundVariables?: Record<string, FigmaVariableAlias>;
}

export type FigmaComponentProperties = Record<string, FigmaComponentPropertyValue>;

export type FigmaComponentNodeType = 'COMPONENT' | 'COMPONENT_SET' | 'INSTANCE';

export interface FigmaNodeDocument {
  id: string;
  name: string;
  type: string;
  children?: FigmaNodeDocument[];
  boundVariables?: FigmaBoundVariables;
  componentId?: string;
  componentProperties?: FigmaComponentProperties;
  key?: string;
  description?: string;
  style?: FigmaTextStyle;
  characters?: string;
  fills?: FigmaPaint[];
  strokes?: FigmaPaint[];
  backgroundColor?: FigmaColor;
  absoluteBoundingBox?: FigmaAbsoluteBoundingBox;
  constraints?: FigmaLayoutConstraints;
  layoutMode?: FigmaLayoutMode;
  primaryAxisAlignItems?: string;
  counterAxisAlignItems?: string;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  itemSpacing?: number;
  counterAxisSpacing?: number;
  layoutWrap?: string;
  layoutSizingHorizontal?: string;
  layoutSizingVertical?: string;
  layoutGrow?: number;
  layoutAlign?: string;
  exportSettings?: FigmaExportSetting[];
}
