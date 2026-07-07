import type { ColorEntry, ColorValue, ContrastPair } from '../types/color.types';
import type { FigmaNodeDocument, FigmaPaint } from '../types/figma-node.types';
import { computePaintAlpha, normalizeFigmaColor } from '../mappers/figma-paint.mapper';
import { normalizeNodeId } from '../utils/normalize-node-id';

interface NodeContext {
  node: FigmaNodeDocument;
  parentId: string | null;
}

function buildNodeMap(root: FigmaNodeDocument): Map<string, NodeContext> {
  const map = new Map<string, NodeContext>();

  function walk(node: FigmaNodeDocument, parentId: string | null): void {
    const nodeId = normalizeNodeId(node.id);
    map.set(nodeId, { node, parentId });

    const children = node.children ?? [];
    for (const child of children) {
      walk(child, nodeId);
    }
  }

  walk(root, null);
  return map;
}

function isVisiblePaint(paint: FigmaPaint): boolean {
  return paint.visible !== false;
}

function resolveSolidBackgroundColor(node: FigmaNodeDocument): ColorValue | null {
  if (node.backgroundColor) {
    const syntheticPaint: FigmaPaint = { type: 'SOLID', color: node.backgroundColor };
    const alpha = computePaintAlpha(syntheticPaint, node.backgroundColor);
    if (alpha > 0) {
      return normalizeFigmaColor(node.backgroundColor, alpha);
    }
  }

  const fills = node.fills ?? [];
  for (const paint of fills) {
    if (!isVisiblePaint(paint) || paint.type !== 'SOLID' || !paint.color) {
      continue;
    }

    const alpha = computePaintAlpha(paint, paint.color);
    if (alpha > 0) {
      return normalizeFigmaColor(paint.color, alpha);
    }
  }

  return null;
}

function findAncestorBackground(
  startParentId: string | null,
  nodeMap: Map<string, NodeContext>,
): { backgroundNodeId: string; backgroundColor: ColorValue } | null {
  let currentParentId = startParentId;

  while (currentParentId) {
    const context = nodeMap.get(currentParentId);
    if (!context) {
      break;
    }

    const backgroundColor = resolveSolidBackgroundColor(context.node);
    if (backgroundColor) {
      return {
        backgroundNodeId: currentParentId,
        backgroundColor,
      };
    }

    currentParentId = context.parentId;
  }

  return null;
}

function buildPairId(textNodeId: string, backgroundNodeId: string): string {
  return `${textNodeId}__on__${backgroundNodeId}`;
}

export function resolveContrastPairs(
  entries: ColorEntry[],
  rootDocument: FigmaNodeDocument,
): ContrastPair[] {
  const nodeMap = buildNodeMap(rootDocument);
  const pairs: ContrastPair[] = [];
  const seenPairIds = new Set<string>();

  const textColorEntries = entries.filter(
    (entry) => entry.usage === 'text' && entry.paintType === 'SOLID' && entry.color,
  );

  for (const textEntry of textColorEntries) {
    const context = nodeMap.get(textEntry.nodeId);
    if (!context || !textEntry.color) {
      continue;
    }

    const background = findAncestorBackground(context.parentId, nodeMap);
    if (!background) {
      continue;
    }

    const pairId = buildPairId(textEntry.nodeId, background.backgroundNodeId);
    if (seenPairIds.has(pairId)) {
      continue;
    }

    seenPairIds.add(pairId);
    pairs.push({
      pairId,
      textNodeId: textEntry.nodeId,
      foregroundNodeId: textEntry.nodeId,
      backgroundNodeId: background.backgroundNodeId,
      foregroundColor: textEntry.color,
      backgroundColor: background.backgroundColor,
      pairType: 'text-on-background',
    });
  }

  return pairs;
}
