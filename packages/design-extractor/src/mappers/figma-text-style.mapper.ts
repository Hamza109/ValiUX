/**
 * Figma TEXT node → TypographyEntry field mapping (Figma REST API node document).
 *
 * | Figma field                         | TypographyEntry field   |
 * |-------------------------------------|-------------------------|
 * | id                                  | nodeId                  |
 * | name                                | name                    |
 * | (caller) parent id                  | parentNodeId            |
 * | style.fontFamily                    | fontFamily              |
 * | style.fontSize                      | fontSize                |
 * | style.fontWeight                    | fontWeight              |
 * | style.lineHeightPx                  | lineHeight (PIXELS)     |
 * | style.lineHeightPercentFontSize     | lineHeight (PERCENT)    |
 * | style.letterSpacing                 | letterSpacing           |
 * | style.textAlignHorizontal           | textAlignHorizontal     |
 * | style.textAlignVertical             | textAlignVertical       |
 * | style.textDecoration                | textDecoration          |
 * | style.textCase                      | textCase                |
 * | characters                          | characters (optional)   |
 *
 * OQ-03: fail mapping when BOTH fontFamily AND fontSize are absent.
 * OQ-04: include characters when present on the node.
 */
import { EXTRACTION_MALFORMED_NODE } from '../errors/extraction-error.codes';
import type { ExtractionError } from '../types/extraction.types';
import type { FigmaNodeDocument } from '../types/figma-node.types';
import type { NormalizedLineHeight, TypographyEntry } from '../types/typography.types';
import { normalizeNodeId } from '../utils/normalize-node-id';

export type TextStyleMappingResult =
  | { success: true; entry: TypographyEntry }
  | { success: false; error: ExtractionError };

function normalizeLineHeight(style: NonNullable<FigmaNodeDocument['style']>): NormalizedLineHeight | undefined {
  if (typeof style.lineHeightPx === 'number') {
    return { value: style.lineHeightPx, unit: 'PIXELS' };
  }

  if (typeof style.lineHeightPercentFontSize === 'number') {
    return { value: style.lineHeightPercentFontSize, unit: 'PERCENT' };
  }

  return undefined;
}

export function mapFigmaTextNodeToEntry(
  node: FigmaNodeDocument,
  parentNodeId: string,
): TextStyleMappingResult {
  if (!node.id || typeof node.id !== 'string') {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'TEXT node is missing a valid id field',
        nodeId: node.id,
      },
    };
  }

  const nodeId = normalizeNodeId(node.id);
  const name = typeof node.name === 'string' ? node.name : '';
  const style = node.style ?? {};
  const hasFontFamily = typeof style.fontFamily === 'string' && style.fontFamily.length > 0;
  const hasFontSize = typeof style.fontSize === 'number';

  if (!hasFontFamily && !hasFontSize) {
    return {
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'TEXT node is missing both fontFamily and fontSize in style payload',
        nodeId,
      },
    };
  }

  const entry: TypographyEntry = {
    nodeId,
    name,
    parentNodeId: normalizeNodeId(parentNodeId),
  };

  if (hasFontFamily) {
    entry.fontFamily = style.fontFamily;
  }

  if (hasFontSize) {
    entry.fontSize = style.fontSize;
  }

  if (typeof style.fontWeight === 'number') {
    entry.fontWeight = style.fontWeight;
  }

  const lineHeight = normalizeLineHeight(style);
  if (lineHeight) {
    entry.lineHeight = lineHeight;
  }

  if (typeof style.letterSpacing === 'number') {
    entry.letterSpacing = style.letterSpacing;
  }

  if (style.textAlignHorizontal) {
    entry.textAlignHorizontal = style.textAlignHorizontal;
  }

  if (style.textAlignVertical) {
    entry.textAlignVertical = style.textAlignVertical;
  }

  if (style.textDecoration) {
    entry.textDecoration = style.textDecoration;
  }

  if (style.textCase) {
    entry.textCase = style.textCase;
  }

  if (typeof node.characters === 'string') {
    entry.characters = node.characters;
  }

  return { success: true, entry };
}
