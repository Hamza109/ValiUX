import { mapFigmaLayoutNode } from '../src/mappers/figma-layout.mapper';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

function buildNode(overrides: Partial<FigmaNodeDocument> = {}): FigmaNodeDocument {
  return {
    id: '1:100',
    name: 'Frame',
    type: 'FRAME',
    ...overrides,
  };
}

describe('mapFigmaLayoutNode', () => {
  it('maps auto-layout frame with padding, spacing, and alignment', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        id: '80:800',
        name: 'Auto Layout Screen',
        absoluteBoundingBox: { x: 0, y: 0, width: 375, height: 812 },
        layoutMode: 'VERTICAL',
        primaryAxisAlignItems: 'MIN',
        counterAxisAlignItems: 'CENTER',
        paddingTop: 24,
        paddingRight: 16,
        paddingBottom: 24,
        paddingLeft: 16,
        itemSpacing: 12,
        counterAxisSpacing: 8,
        layoutWrap: 'NO_WRAP',
      }),
      null,
    );

    expect(entry).toMatchObject({
      nodeId: '80:800',
      name: 'Auto Layout Screen',
      parentNodeId: null,
      x: 0,
      y: 0,
      width: 375,
      height: 812,
      autoLayout: {
        layoutMode: 'VERTICAL',
        primaryAxisAlignItems: 'MIN',
        counterAxisAlignItems: 'CENTER',
        paddingTop: 24,
        paddingRight: 16,
        paddingBottom: 24,
        paddingLeft: 16,
        itemSpacing: 12,
        counterAxisSpacing: 8,
        layoutWrap: 'NO_WRAP',
      },
    });
  });

  it('maps horizontal auto-layout child with sizing and grow fields', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        id: '80:811',
        name: 'Title',
        type: 'TEXT',
        absoluteBoundingBox: { x: 16, y: 32, width: 200, height: 32 },
        layoutGrow: 1,
        layoutAlign: 'STRETCH',
        layoutSizingHorizontal: 'FILL',
        layoutSizingVertical: 'HUG',
      }),
      '80:810',
    );

    expect(entry).toMatchObject({
      nodeId: '80:811',
      parentNodeId: '80:810',
      layoutGrow: 1,
      layoutAlign: 'STRETCH',
      layoutSizingHorizontal: 'FILL',
      layoutSizingVertical: 'HUG',
    });
    expect(entry?.autoLayout).toBeUndefined();
  });

  it('maps constraints on nodes without auto-layout', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        id: '90:910',
        name: 'Pinned Left',
        type: 'RECTANGLE',
        absoluteBoundingBox: { x: 20, y: 20, width: 100, height: 50 },
        constraints: { horizontal: 'LEFT', vertical: 'TOP' },
      }),
      '90:900',
    );

    expect(entry).toMatchObject({
      nodeId: '90:910',
      constraints: { horizontal: 'LEFT', vertical: 'TOP' },
    });
    expect(entry?.autoLayout).toBeUndefined();
  });

  it('returns null when bounding box is absent', () => {
    const entry = mapFigmaLayoutNode(buildNode({ id: '110:1120' }), '110:1100');

    expect(entry).toBeNull();
  });

  it('returns null for zero-width bounding box', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        absoluteBoundingBox: { x: 50, y: 50, width: 0, height: 40 },
      }),
      null,
    );

    expect(entry).toBeNull();
  });

  it('returns null for zero-height bounding box', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        absoluteBoundingBox: { x: 50, y: 50, width: 40, height: 0 },
      }),
      null,
    );

    expect(entry).toBeNull();
  });

  it('returns null when bounding box is missing required dimensions', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        absoluteBoundingBox: { x: 100, y: 100, width: 50 } as FigmaNodeDocument['absoluteBoundingBox'],
      }),
      null,
    );

    expect(entry).toBeNull();
  });

  it('does not populate autoLayout when layoutMode is NONE', () => {
    const entry = mapFigmaLayoutNode(
      buildNode({
        absoluteBoundingBox: { x: 16, y: 84, width: 343, height: 120 },
        layoutMode: 'NONE',
        paddingTop: 8,
        itemSpacing: 4,
      }),
      '80:800',
    );

    expect(entry?.autoLayout).toBeUndefined();
    expect(entry).toMatchObject({
      x: 16,
      y: 84,
      width: 343,
      height: 120,
    });
  });
});
