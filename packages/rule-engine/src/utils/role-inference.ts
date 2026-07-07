import type { DesignHierarchy } from '@ux-validator/design-extractor';
import type { TypographyEntry } from '@ux-validator/design-extractor';
import type { InferredRole } from '../types/typography-rule.types';
import { inferRoleFromName } from './naming-heuristics';

function clusterByFontSize(entries: TypographyEntry[]): Map<number, TypographyEntry[]> {
  const clusters = new Map<number, TypographyEntry[]>();

  for (const entry of entries) {
    if (typeof entry.fontSize !== 'number') {
      continue;
    }
    const existing = clusters.get(entry.fontSize) ?? [];
    existing.push(entry);
    clusters.set(entry.fontSize, existing);
  }

  return clusters;
}

function assignClusterRoles(
  sortedSizes: number[],
  clusters: Map<number, TypographyEntry[]>,
  roles: Map<string, InferredRole>,
): void {
  if (sortedSizes.length === 0) {
    return;
  }

  if (sortedSizes.length === 1) {
    for (const entry of clusters.get(sortedSizes[0]) ?? []) {
      if (!roles.has(entry.nodeId)) {
        roles.set(entry.nodeId, 'body');
      }
    }
    return;
  }

  const largest = sortedSizes[0];
  const smallest = sortedSizes[sortedSizes.length - 1];
  const middleSizes = sortedSizes.slice(1, -1);

  for (const entry of clusters.get(largest) ?? []) {
    if (!roles.has(entry.nodeId)) {
      roles.set(entry.nodeId, 'heading');
    }
  }

  for (const size of middleSizes) {
    for (const entry of clusters.get(size) ?? []) {
      if (!roles.has(entry.nodeId)) {
        roles.set(entry.nodeId, 'body');
      }
    }
  }

  if (sortedSizes.length >= 3) {
    for (const entry of clusters.get(smallest) ?? []) {
      if (!roles.has(entry.nodeId)) {
        roles.set(entry.nodeId, 'caption');
      }
    }
  } else {
    for (const entry of clusters.get(smallest) ?? []) {
      if (!roles.has(entry.nodeId)) {
        roles.set(entry.nodeId, 'body');
      }
    }
  }
}

function applyWeightPass(entries: TypographyEntry[], roles: Map<string, InferredRole>): void {
  const bySize = new Map<number, TypographyEntry[]>();

  for (const entry of entries) {
    if (typeof entry.fontSize !== 'number') {
      continue;
    }
    const group = bySize.get(entry.fontSize) ?? [];
    group.push(entry);
    bySize.set(entry.fontSize, group);
  }

  for (const group of bySize.values()) {
    if (group.length < 2) {
      continue;
    }

    const sorted = [...group].sort((a, b) => (b.fontWeight ?? 400) - (a.fontWeight ?? 400));
    const heaviest = sorted[0];
    const lightest = sorted[sorted.length - 1];

    if ((heaviest.fontWeight ?? 400) > (lightest.fontWeight ?? 400)) {
      const currentHeaviestRole = roles.get(heaviest.nodeId);
      const currentLightestRole = roles.get(lightest.nodeId);

      if (!currentHeaviestRole || currentHeaviestRole === 'body') {
        roles.set(heaviest.nodeId, 'heading');
      }
      if (!currentLightestRole) {
        roles.set(lightest.nodeId, 'body');
      }
    }
  }
}

export function inferTextRoles(
  entries: TypographyEntry[],
  _hierarchy?: DesignHierarchy,
): Map<string, InferredRole> {
  const roles = new Map<string, InferredRole>();

  for (const entry of entries) {
    const namedRole = inferRoleFromName(entry.name);
    if (namedRole) {
      roles.set(entry.nodeId, namedRole);
    }
  }

  const clusters = clusterByFontSize(entries);
  const sortedSizes = [...clusters.keys()].sort((a, b) => b - a);
  assignClusterRoles(sortedSizes, clusters, roles);
  applyWeightPass(entries, roles);

  for (const entry of entries) {
    if (!roles.has(entry.nodeId)) {
      roles.set(entry.nodeId, 'body');
    }
  }

  return roles;
}
