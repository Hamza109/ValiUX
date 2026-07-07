/**
 * Layout extraction types (US-013).
 *
 * US-013 owns the canonical constraint model on `LayoutEntry.constraints`.
 * US-014 MUST reference `LayoutEntry` by `nodeId` — not duplicate constraint extraction.
 *
 * Out of scope for this module:
 * - Media metadata (US-014), variables/components (US-015)
 * - Layout/spacing rule evaluation (US-021/US-022)
 * - Async worker orchestration (US-035)
 */

export type FigmaConstraintAxis =
  | 'MIN'
  | 'MAX'
  | 'CENTER'
  | 'STRETCH'
  | 'SCALE'
  | 'LEFT'
  | 'RIGHT'
  | 'TOP'
  | 'BOTTOM'
  | 'LEFT_RIGHT'
  | 'TOP_BOTTOM';

export interface LayoutConstraints {
  horizontal: FigmaConstraintAxis | string;
  vertical: FigmaConstraintAxis | string;
}

export type LayoutMode = 'NONE' | 'HORIZONTAL' | 'VERTICAL';

export type LayoutSizing = 'FIXED' | 'HUG' | 'FILL';

export type LayoutAlign = 'INHERIT' | 'STRETCH' | 'MIN' | 'CENTER' | 'MAX';

export interface AutoLayoutProperties {
  layoutMode: LayoutMode;
  primaryAxisAlignItems?: string;
  counterAxisAlignItems?: string;
  paddingTop: number;
  paddingRight: number;
  paddingBottom: number;
  paddingLeft: number;
  itemSpacing: number;
  counterAxisSpacing?: number;
  layoutWrap?: string;
}

export interface LayoutEntry {
  nodeId: string;
  name: string;
  parentNodeId: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  constraints?: LayoutConstraints;
  autoLayout?: AutoLayoutProperties;
  layoutSizingHorizontal?: LayoutSizing | string;
  layoutSizingVertical?: LayoutSizing | string;
  layoutGrow?: number;
  layoutAlign?: LayoutAlign | string;
}

export interface LayoutDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  entries: LayoutEntry[];
  extractedAt: string;
}
