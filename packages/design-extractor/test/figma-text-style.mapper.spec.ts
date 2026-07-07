import { mapFigmaTextNodeToEntry } from '../src/mappers/figma-text-style.mapper';
import { EXTRACTION_MALFORMED_NODE } from '../src/errors/extraction-error.codes';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

function buildTextNode(overrides: Partial<FigmaNodeDocument> = {}): FigmaNodeDocument {
  return {
    id: '1:500',
    name: 'Sample Text',
    type: 'TEXT',
    characters: 'Hello world',
    style: {
      fontFamily: 'Inter',
      fontSize: 16,
      fontWeight: 400,
      lineHeightPx: 24,
      letterSpacing: 0,
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      textDecoration: 'NONE',
      textCase: 'ORIGINAL',
    },
    ...overrides,
  };
}

describe('mapFigmaTextNodeToEntry', () => {
  it('maps full style payload to TypographyEntry', () => {
    const result = mapFigmaTextNodeToEntry(buildTextNode(), '1:100');

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry).toEqual({
      nodeId: '1:500',
      name: 'Sample Text',
      parentNodeId: '1:100',
      fontFamily: 'Inter',
      fontSize: 16,
      fontWeight: 400,
      lineHeight: { value: 24, unit: 'PIXELS' },
      letterSpacing: 0,
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      textDecoration: 'NONE',
      textCase: 'ORIGINAL',
      characters: 'Hello world',
    });
  });

  it('normalizes lineHeightPx to PIXELS unit', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        style: {
          fontFamily: 'Inter',
          fontSize: 16,
          lineHeightPx: 22,
        },
      }),
      '1:100',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry.lineHeight).toEqual({ value: 22, unit: 'PIXELS' });
  });

  it('normalizes lineHeightPercentFontSize to PERCENT unit', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        style: {
          fontFamily: 'Roboto',
          fontSize: 18,
          lineHeightPercentFontSize: 150,
        },
      }),
      '1:100',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry.lineHeight).toEqual({ value: 150, unit: 'PERCENT' });
  });

  it('prefers lineHeightPx when both line height fields are present', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        style: {
          fontFamily: 'Inter',
          fontSize: 16,
          lineHeightPx: 20,
          lineHeightPercentFontSize: 140,
        },
      }),
      '1:100',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry.lineHeight).toEqual({ value: 20, unit: 'PIXELS' });
  });

  it('succeeds with partial style when fontFamily is present', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        style: {
          fontFamily: 'Inter',
        },
      }),
      '1:100',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry.fontFamily).toBe('Inter');
    expect(result.entry.fontSize).toBeUndefined();
  });

  it('succeeds with partial style when fontSize is present', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        style: {
          fontSize: 14,
        },
      }),
      '1:100',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry.fontSize).toBe(14);
    expect(result.entry.fontFamily).toBeUndefined();
  });

  it('fails when both fontFamily and fontSize are absent (OQ-03)', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        style: {
          fontWeight: 500,
        },
      }),
      '1:100',
    );

    expect(result.success).toBe(false);
    if (result.success) {
      return;
    }

    expect(result.error.code).toBe(EXTRACTION_MALFORMED_NODE);
    expect(result.error.nodeId).toBe('1:500');
    expect(result.error.message).toContain('fontFamily and fontSize');
  });

  it('omits optional characters when not present', () => {
    const result = mapFigmaTextNodeToEntry(
      buildTextNode({
        characters: undefined,
      }),
      '1:100',
    );

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.entry.characters).toBeUndefined();
  });
});
