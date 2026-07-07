import type { MediaEntry } from '@ux-validator/design-extractor';

import type { ContentComponentType } from '../types/classified-component.types';

export interface MediaJoinSignal {
  nodeId: string;
  componentType: Extract<ContentComponentType, 'image' | 'icon'>;
  name: string;
  parentNodeId: string | null;
}

export function resolveMediaJoin(entry: MediaEntry): MediaJoinSignal | null {
  if (entry.mediaKind === 'emoji') {
    return null;
  }

  if (entry.mediaKind === 'icon') {
    return {
      nodeId: entry.nodeId,
      componentType: 'icon',
      name: entry.name,
      parentNodeId: entry.parentNodeId,
    };
  }

  if (entry.mediaKind === 'image' || entry.mediaKind === 'image-fill') {
    return {
      nodeId: entry.nodeId,
      componentType: 'image',
      name: entry.name,
      parentNodeId: entry.parentNodeId,
    };
  }

  return null;
}
