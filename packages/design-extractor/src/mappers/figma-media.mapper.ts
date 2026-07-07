/**
 * Figma node → MediaEntry field mapping (Figma REST API node document).
 *
 * | Figma signal              | MediaEntry field              |
 * |---------------------------|-------------------------------|
 * | id                        | nodeId                        |
 * | name                      | name                          |
 * | (caller) parent id        | parentNodeId                  |
 * | type: IMAGE               | mediaKind: 'image'            |
 * | type: VECTOR              | mediaKind: 'icon'             |
 * | type: BOOLEAN_OPERATION   | mediaKind: 'icon'             |
 * | fills[].type: IMAGE       | mediaKind: 'image-fill'       |
 * | fills[].type: EMOJI       | mediaKind: 'emoji'            |
 * | fills[].imageRef          | imageRef                      |
 * | fills[].scaleMode         | scaleMode                     |
 * | absoluteBoundingBox       | width, height                 |
 * | exportSettings            | exportSettings                |
 *
 * OQ-02: all VECTOR nodes treated as icon for MVP.
 * Constraints: NOT mapped here — join US-013 LayoutEntry by nodeId.
 */
import type { MediaEntry, MediaExportSetting } from '../types/media.types';
import type { FigmaNodeDocument, FigmaPaint } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

function isVisiblePaint(paint: FigmaPaint): boolean {
  return paint.visible !== false;
}

function findVisiblePaint(
  paints: FigmaPaint[] | undefined,
  type: string,
): FigmaPaint | undefined {
  return paints?.find((paint) => isVisiblePaint(paint) && paint.type === type);
}

function hasPositiveDimensions(node: FigmaNodeDocument): boolean {
  const box = node.absoluteBoundingBox;
  if (!box) {
    return false;
  }

  return (
    typeof box.width === 'number' &&
    typeof box.height === 'number' &&
    Number.isFinite(box.width) &&
    Number.isFinite(box.height) &&
    box.width > 0 &&
    box.height > 0
  );
}

function mapExportSettings(node: FigmaNodeDocument): MediaExportSetting[] | undefined {
  if (!node.exportSettings?.length) {
    return undefined;
  }

  return node.exportSettings.map((setting) => ({
    suffix: setting.suffix,
    format: setting.format,
    constraint: setting.constraint
      ? { type: setting.constraint.type, value: setting.constraint.value }
      : undefined,
  }));
}

function resolveMediaKind(node: FigmaNodeDocument): {
  mediaKind: MediaEntry['mediaKind'];
  imageRef?: string;
  scaleMode?: string;
} | null {
  if (node.type === 'IMAGE') {
    const imagePaint = findVisiblePaint(node.fills, 'IMAGE') ?? node.fills?.[0];
    return {
      mediaKind: 'image',
      imageRef: imagePaint?.imageRef,
      scaleMode: imagePaint?.scaleMode,
    };
  }

  if (node.type === 'VECTOR' || node.type === 'BOOLEAN_OPERATION') {
    return { mediaKind: 'icon' };
  }

  const imageFill = findVisiblePaint(node.fills, 'IMAGE');
  if (imageFill) {
    return {
      mediaKind: 'image-fill',
      imageRef: imageFill.imageRef,
      scaleMode: imageFill.scaleMode,
    };
  }

  const emojiFill = findVisiblePaint(node.fills, 'EMOJI');
  if (emojiFill) {
    return {
      mediaKind: 'emoji',
      imageRef: emojiFill.imageRef,
    };
  }

  return null;
}

export function mapFigmaMediaNode(
  node: FigmaNodeDocument,
  parentId: string | null,
): MediaEntry | null {
  if (!node.id || typeof node.id !== 'string') {
    return null;
  }

  if (!hasPositiveDimensions(node)) {
    return null;
  }

  const media = resolveMediaKind(node);
  if (!media) {
    return null;
  }

  const box = node.absoluteBoundingBox!;
  const entry: MediaEntry = {
    nodeId: normalizeNodeId(node.id),
    name: typeof node.name === 'string' ? node.name : '',
    parentNodeId: parentId ? normalizeNodeId(parentId) : null,
    mediaKind: media.mediaKind,
    width: box.width,
    height: box.height,
  };

  if (media.imageRef) {
    entry.imageRef = media.imageRef;
  }

  if (media.scaleMode) {
    entry.scaleMode = media.scaleMode;
  }

  const exportSettings = mapExportSettings(node);
  if (exportSettings) {
    entry.exportSettings = exportSettings;
  }

  return entry;
}
