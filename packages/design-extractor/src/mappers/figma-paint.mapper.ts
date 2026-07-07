/**
 * Figma paint → ColorEntry field mapping (Figma REST API node document).
 *
 * | Figma field              | ColorEntry field              |
 * |--------------------------|-------------------------------|
 * | id                       | nodeId                        |
 * | name                     | name                          |
 * | (caller) parent id       | parentNodeId                  |
 * | fills[i] (SOLID, TEXT)   | usage: 'text'                 |
 * | fills[i] (SOLID, other)  | usage: 'fill'                 |
 * | strokes[i] (SOLID)       | usage: 'stroke'               |
 * | backgroundColor (FRAME)  | usage: 'background'           |
 * | color.r/g/b/a (0–1)      | ColorValue.rgba + hex         |
 * | paint.type               | paintType                     |
 * | array index              | paintIndex                    |
 *
 * OQ-05: gradient/image paints — paintType metadata only; no normalized color.
 * OQ-07: skip paints when computed alpha === 0.
 * OQ-08: fail SOLID paint when color object is entirely missing.
 */
import { EXTRACTION_MALFORMED_NODE } from '../errors/extraction-error.codes';
import type { ExtractionError } from '../types/extraction.types';
import type { ColorEntry, ColorUsage, ColorValue } from '../types/color.types';
import type { FigmaColor, FigmaNodeDocument, FigmaPaint } from '../types/figma-node.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

export type SolidPaintMappingResult =
  | { success: true; entry: ColorEntry }
  | { success: false; error: ExtractionError }
  | { skipped: true };

function clampChannel(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function channelToByte(value: number): number {
  return Math.round(clampChannel(value) * 255);
}

function byteToHex(byte: number): string {
  return byte.toString(16).padStart(2, '0').toUpperCase();
}

export function computePaintAlpha(paint: FigmaPaint, color: FigmaColor): number {
  const colorAlpha = typeof color.a === 'number' ? color.a : 1;
  const paintOpacity = typeof paint.opacity === 'number' ? paint.opacity : 1;
  return clampChannel(colorAlpha * paintOpacity);
}

export function normalizeFigmaColor(color: FigmaColor, opacityOverride?: number): ColorValue {
  const r = clampChannel(color.r);
  const g = clampChannel(color.g);
  const b = clampChannel(color.b);
  const baseAlpha = typeof color.a === 'number' ? color.a : 1;
  const opacity = typeof opacityOverride === 'number' ? clampChannel(opacityOverride) : clampChannel(baseAlpha);

  const rByte = channelToByte(r);
  const gByte = channelToByte(g);
  const bByte = channelToByte(b);
  const aByte = channelToByte(opacity);

  const rgbHex = `${byteToHex(rByte)}${byteToHex(gByte)}${byteToHex(bByte)}`;
  const hex = opacity < 1 ? `#${rgbHex}${byteToHex(aByte)}` : `#${rgbHex}`;

  return {
    hex,
    rgba: { r, g, b, a: opacity },
    opacity,
  };
}

export function mapFigmaSolidPaint(
  node: FigmaNodeDocument,
  paint: FigmaPaint,
  usage: ColorUsage,
  paintIndex: number,
  parentNodeId: string | null,
): SolidPaintMappingResult {
  if (!node.id || typeof node.id !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'Node is missing a valid id field',
        nodeId: node.id,
      },
    };
  }

  if (paint.type !== 'SOLID') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: `Expected SOLID paint but received ${paint.type}`,
        nodeId: normalizeNodeId(node.id),
      },
    };
  }

  if (!paint.color) {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'SOLID paint is missing color channels',
        nodeId: normalizeNodeId(node.id),
      },
    };
  }

  const alpha = computePaintAlpha(paint, paint.color);
  if (alpha === 0) {
    return { skipped: true };
  }

  const nodeId = normalizeNodeId(node.id);
  const name = typeof node.name === 'string' ? node.name : '';

  return {
    success: true,
    entry: {
      nodeId,
      name,
      parentNodeId: parentNodeId ? normalizeNodeId(parentNodeId) : null,
      usage,
      color: normalizeFigmaColor(paint.color, alpha),
      paintIndex,
      paintType: 'SOLID',
    },
  };
}

export function mapNonSolidPaint(
  node: FigmaNodeDocument,
  paint: FigmaPaint,
  usage: ColorUsage,
  paintIndex: number,
  parentNodeId: string | null,
): ColorEntry | null {
  if (paint.visible === false) {
    return null;
  }

  if (!node.id || typeof node.id !== 'string') {
    return null;
  }

  return {
    nodeId: normalizeNodeId(node.id),
    name: typeof node.name === 'string' ? node.name : '',
    parentNodeId: parentNodeId ? normalizeNodeId(parentNodeId) : null,
    usage,
    paintIndex,
    paintType: paint.type,
  };
}
