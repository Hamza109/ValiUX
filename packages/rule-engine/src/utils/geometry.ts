import type { LayoutEntry } from '@ux-validator/design-extractor';

export interface BoundingBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export function toBoundingBox(entry: LayoutEntry): BoundingBox {
  return {
    left: entry.x,
    top: entry.y,
    right: entry.x + entry.width,
    bottom: entry.y + entry.height,
  };
}

export function boxesOverlap(a: BoundingBox, b: BoundingBox): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function groupByParent(entries: LayoutEntry[]): Map<string | null, LayoutEntry[]> {
  const groups = new Map<string | null, LayoutEntry[]>();

  for (const entry of entries) {
    const group = groups.get(entry.parentNodeId) ?? [];
    group.push(entry);
    groups.set(entry.parentNodeId, group);
  }

  return groups;
}

export function horizontalGap(a: LayoutEntry, b: LayoutEntry): number {
  const aRight = a.x + a.width;
  const bRight = b.x + b.width;

  if (aRight <= b.x) {
    return b.x - aRight;
  }
  if (bRight <= a.x) {
    return a.x - bRight;
  }

  return 0;
}

export function verticalGap(a: LayoutEntry, b: LayoutEntry): number {
  const aBottom = a.y + a.height;
  const bBottom = b.y + b.height;

  if (aBottom <= b.y) {
    return b.y - aBottom;
  }
  if (bBottom <= a.y) {
    return a.y - bBottom;
  }

  return 0;
}
