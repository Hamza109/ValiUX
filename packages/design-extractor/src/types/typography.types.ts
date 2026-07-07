export type LineHeightUnit = 'PIXELS' | 'PERCENT';

export interface NormalizedLineHeight {
  value: number;
  unit: LineHeightUnit;
}

export interface TypographyEntry {
  nodeId: string;
  name: string;
  parentNodeId: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: NormalizedLineHeight;
  letterSpacing?: number;
  textAlignHorizontal?: string;
  textAlignVertical?: string;
  textDecoration?: string;
  textCase?: string;
  characters?: string;
}

export interface TypographyDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  entries: TypographyEntry[];
  extractedAt: string;
}
