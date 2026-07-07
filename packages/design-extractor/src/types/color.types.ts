export interface ColorValue {
  hex: string;
  rgba: {
    r: number;
    g: number;
    b: number;
    a: number;
  };
  opacity: number;
}

export type ColorUsage = 'fill' | 'stroke' | 'text' | 'background';

export type FigmaPaintType =
  | 'SOLID'
  | 'GRADIENT_LINEAR'
  | 'GRADIENT_RADIAL'
  | 'GRADIENT_ANGULAR'
  | 'GRADIENT_DIAMOND'
  | 'IMAGE'
  | 'EMOJI';

export interface ColorEntry {
  nodeId: string;
  name: string;
  parentNodeId: string | null;
  usage: ColorUsage;
  color?: ColorValue;
  paintIndex?: number;
  paintType: FigmaPaintType | string;
}

export interface ContrastPair {
  pairId: string;
  textNodeId: string;
  foregroundNodeId: string;
  backgroundNodeId: string;
  foregroundColor: ColorValue;
  backgroundColor: ColorValue;
  pairType: 'text-on-background';
}

export interface ColorDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  entries: ColorEntry[];
  contrastPairs: ContrastPair[];
  extractedAt: string;
}
