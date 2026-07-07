import type { FigmaFrameSummary } from './figma-connector.interface';

export interface FigmaDocumentNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaDocumentNode[];
}

export function normalizeNodeId(id: string): string {
  return id.includes(':') ? id : id.replace(/-/g, ':');
}

export function discoverTopLevelFrames(document: FigmaDocumentNode): FigmaFrameSummary[] {
  const frames: FigmaFrameSummary[] = [];
  const pages = document.children ?? [];

  for (const page of pages) {
    const pageChildren = page.children ?? [];
    for (const child of pageChildren) {
      if (child.type === 'FRAME') {
        frames.push({
          id: normalizeNodeId(child.id),
          name: child.name,
          pageName: page.name,
        });
      }
    }
  }

  return frames;
}
