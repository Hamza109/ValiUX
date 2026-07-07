/**
 * Figma node → LayoutEntry field mapping (Figma REST API node document).
 *
 * | Figma field                    | LayoutEntry field              |
 * |--------------------------------|--------------------------------|
 * | id                             | nodeId                         |
 * | name                           | name                           |
 * | (caller) parent id             | parentNodeId                   |
 * | absoluteBoundingBox.x/y        | x, y                           |
 * | absoluteBoundingBox.width/height | width, height                |
 * | constraints                    | constraints                    |
 * | layoutMode + padding/spacing   | autoLayout                     |
 * | layoutSizingHorizontal/Vertical | layoutSizingHorizontal/Vertical |
 * | layoutGrow                     | layoutGrow                     |
 * | layoutAlign                    | layoutAlign                    |
 *
 * OQ-02: skip nodes with zero-width or zero-height bounding boxes.
 * OQ-03: skip nodes when absoluteBoundingBox is entirely absent.
 */
import type { AutoLayoutProperties, LayoutEntry } from '../types/layout.types';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function isPositiveDimension(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function hasResolvableBoundingBox(node: FigmaNodeDocument): boolean {
  const box = node.absoluteBoundingBox;
  if (!box) {
    return false;
  }

  return (
    typeof box.x === 'number' &&
    typeof box.y === 'number' &&
    isPositiveDimension(box.width) &&
    isPositiveDimension(box.height)
  );
}

function mapAutoLayout(node: FigmaNodeDocument): AutoLayoutProperties | undefined {
  const layoutMode = node.layoutMode;
  if (layoutMode !== 'HORIZONTAL' && layoutMode !== 'VERTICAL') {
    return undefined;
  }

  return {
    layoutMode,
    primaryAxisAlignItems: node.primaryAxisAlignItems,
    counterAxisAlignItems: node.counterAxisAlignItems,
    paddingTop: node.paddingTop ?? 0,
    paddingRight: node.paddingRight ?? 0,
    paddingBottom: node.paddingBottom ?? 0,
    paddingLeft: node.paddingLeft ?? 0,
    itemSpacing: node.itemSpacing ?? 0,
    counterAxisSpacing: node.counterAxisSpacing,
    layoutWrap: node.layoutWrap,
  };
}

export function mapFigmaLayoutNode(
  node: FigmaNodeDocument,
  parentId: string | null,
): LayoutEntry | null {
  if (!node.id || typeof node.id !== 'string') {
    return null;
  }

  if (!hasResolvableBoundingBox(node)) {
    return null;
  }

  const box = node.absoluteBoundingBox!;
  const nodeId = normalizeNodeId(node.id);
  const entry: LayoutEntry = {
    nodeId,
    name: typeof node.name === 'string' ? node.name : '',
    parentNodeId: parentId ? normalizeNodeId(parentId) : null,
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
  };

  if (node.constraints?.horizontal && node.constraints?.vertical) {
    entry.constraints = {
      horizontal: node.constraints.horizontal,
      vertical: node.constraints.vertical,
    };
  }

  const autoLayout = mapAutoLayout(node);
  if (autoLayout) {
    entry.autoLayout = autoLayout;
  }

  if (node.layoutSizingHorizontal) {
    entry.layoutSizingHorizontal = node.layoutSizingHorizontal;
  }

  if (node.layoutSizingVertical) {
    entry.layoutSizingVertical = node.layoutSizingVertical;
  }

  if (typeof node.layoutGrow === 'number') {
    entry.layoutGrow = node.layoutGrow;
  }

  if (node.layoutAlign) {
    entry.layoutAlign = node.layoutAlign;
  }

  return entry;
}
