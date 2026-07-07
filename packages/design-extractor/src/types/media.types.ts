/**
 * Media extraction types (US-014).
 *
 * US-014 owns image/icon metadata — NOT the canonical constraint model.
 * US-013 owns `LayoutEntry.constraints`. To access constraint data for a media
 * node, join `MediaEntry.nodeId` with `LayoutDataset.entries` from
 * `extractLayout()` — e.g. `layout.entries.find(e => e.nodeId === media.nodeId)`.
 * Use optional `hasConstraints` (derived via `deriveHasConstraints`) as a
 * convenience flag when `layout` is passed to `extractMedia()`.
 *
 * Out of scope for this module:
 * - Canonical constraint extraction (US-013)
 * - Layout/auto-layout fields (US-013)
 * - Variables/components (US-015)
 * - Component classification (US-016–US-018)
 * - Binary image asset download
 */

export type MediaKind = 'image' | 'icon' | 'image-fill' | 'emoji';

export interface MediaExportSetting {
  suffix?: string;
  format?: string;
  constraint?: {
    type: string;
    value: number;
  };
}

/**
 * Media node record extracted from Figma subtree JSON.
 *
 * Constraint boundary: this type intentionally has NO `constraints` field.
 * Join with US-013 `LayoutEntry` by `nodeId` when constraint context is needed.
 */
export interface MediaEntry {
  nodeId: string;
  name: string;
  parentNodeId: string | null;
  mediaKind: MediaKind;
  width: number;
  height: number;
  imageRef?: string;
  scaleMode?: string;
  exportSettings?: MediaExportSetting[];
  /** Derived from US-013 layout join when `layout` input is provided. */
  hasConstraints?: boolean;
}

export interface MediaDataset {
  fileId: string;
  rootNodeId: string;
  hierarchyRootNodeId: string;
  entries: MediaEntry[];
  extractedAt: string;
  /** Present when media extraction consumed a US-013 layout dataset for joins. */
  layoutRootNodeId?: string;
}
