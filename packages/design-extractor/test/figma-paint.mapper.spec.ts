import {
  computePaintAlpha,
  mapFigmaSolidPaint,
  normalizeFigmaColor,
} from '../src/mappers/figma-paint.mapper';
import { EXTRACTION_MALFORMED_NODE } from '../src/errors/extraction-error.codes';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

function buildNode(overrides: Partial<FigmaNodeDocument> = {}): FigmaNodeDocument {
  return {
    id: '1:100',
    name: 'Shape',
    type: 'RECTANGLE',
    ...overrides,
  };
}

describe('normalizeFigmaColor', () => {
  it('maps opaque RGB channels to uppercase #RRGGBB hex', () => {
    const value = normalizeFigmaColor({ r: 1, g: 0.5, b: 0, a: 1 });

    expect(value.hex).toBe('#FF8000');
    expect(value.rgba).toEqual({ r: 1, g: 0.5, b: 0, a: 1 });
    expect(value.opacity).toBe(1);
  });

  it('maps partial alpha to #RRGGBBAA hex', () => {
    const value = normalizeFigmaColor({ r: 0, g: 0, b: 1, a: 0.5 });

    expect(value.hex).toBe('#0000FF80');
    expect(value.opacity).toBe(0.5);
  });

  it('defaults missing alpha channel to 1', () => {
    const value = normalizeFigmaColor({ r: 0.2, g: 0.4, b: 0.6 });

    expect(value.hex).toBe('#336699');
    expect(value.opacity).toBe(1);
  });
});

describe('computePaintAlpha', () => {
  it('multiplies color alpha by paint opacity', () => {
    const alpha = computePaintAlpha(
      { type: 'SOLID', opacity: 0.5, color: { r: 1, g: 0, b: 0, a: 0.8 } },
      { r: 1, g: 0, b: 0, a: 0.8 },
    );

    expect(alpha).toBe(0.4);
  });
});

describe('mapFigmaSolidPaint', () => {
  it('maps a full SOLID paint to ColorEntry', () => {
    const result = mapFigmaSolidPaint(
      buildNode(),
      {
        type: 'SOLID',
        visible: true,
        color: { r: 0.2, g: 0.4, b: 0.8, a: 1 },
      },
      'fill',
      0,
      '1:50',
    );

    expect(result).toEqual({
      success: true,
      entry: {
        nodeId: '1:100',
        name: 'Shape',
        parentNodeId: '1:50',
        usage: 'fill',
        color: {
          hex: '#3366CC',
          rgba: { r: 0.2, g: 0.4, b: 0.8, a: 1 },
          opacity: 1,
        },
        paintIndex: 0,
        paintType: 'SOLID',
      },
    });
  });

  it('skips zero-alpha paints (OQ-07)', () => {
    const result = mapFigmaSolidPaint(
      buildNode(),
      {
        type: 'SOLID',
        visible: true,
        color: { r: 1, g: 0, b: 0, a: 0 },
      },
      'fill',
      0,
      '1:50',
    );

    expect(result).toEqual({ skipped: true });
  });

  it('fails when SOLID paint is missing color object (OQ-08)', () => {
    const result = mapFigmaSolidPaint(
      buildNode({ id: '2:200' }),
      {
        type: 'SOLID',
        visible: true,
      },
      'fill',
      0,
      '1:50',
    );

    expect(result).toEqual({
      success: false,
      error: {
        code: EXTRACTION_MALFORMED_NODE,
        message: 'SOLID paint is missing color channels',
        nodeId: '2:200',
      },
    });
  });
});
