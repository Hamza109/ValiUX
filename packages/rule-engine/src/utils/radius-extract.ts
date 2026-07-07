import type { LayoutDataset, LayoutEntry } from '@ux-validator/design-extractor';

export type LayoutEntryWithRadius = LayoutEntry & { cornerRadius?: number };

export function extractCornerRadius(nodeId: string, layout: LayoutDataset): number | undefined {
  const entry = layout.entries.find((item) => item.nodeId === nodeId) as
    | LayoutEntryWithRadius
    | undefined;

  if (!entry || typeof entry.cornerRadius !== 'number') {
    return undefined;
  }

  return entry.cornerRadius;
}
