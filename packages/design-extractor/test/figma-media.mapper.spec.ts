import { mapFigmaMediaNode } from '../src/mappers/figma-media.mapper';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

function buildNode(overrides: Partial<FigmaNodeDocument> = {}): FigmaNodeDocument {
  return {
    id: '1:100',
    name: 'Node',
    type: 'RECTANGLE',
    ...overrides,
  };
}

describe('mapFigmaMediaNode', () => {
  it('maps IMAGE node with imageRef, scaleMode, and exportSettings', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '120:1210',
        name: 'Hero Image',
        type: 'IMAGE',
        absoluteBoundingBox: { x: 16, y: 16, width: 343, height: 120 },
        fills: [
          {
            type: 'IMAGE',
            visible: true,
            imageRef: 'abc123hero',
            scaleMode: 'FILL',
          },
        ],
        exportSettings: [
          {
            suffix: '',
            format: 'PNG',
            constraint: { type: 'SCALE', value: 2 },
          },
        ],
      }),
      '120:1200',
    );

    expect(entry).toMatchObject({
      nodeId: '120:1210',
      name: 'Hero Image',
      parentNodeId: '120:1200',
      mediaKind: 'image',
      width: 343,
      height: 120,
      imageRef: 'abc123hero',
      scaleMode: 'FILL',
      exportSettings: [{ suffix: '', format: 'PNG', constraint: { type: 'SCALE', value: 2 } }],
    });
    expect(entry).not.toHaveProperty('constraints');
    expect(entry).not.toHaveProperty('hasConstraints');
  });

  it('maps VECTOR node as icon mediaKind', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '120:1220',
        name: 'Search Icon',
        type: 'VECTOR',
        absoluteBoundingBox: { x: 16, y: 152, width: 24, height: 24 },
      }),
      '120:1200',
    );

    expect(entry).toMatchObject({
      nodeId: '120:1220',
      mediaKind: 'icon',
      width: 24,
      height: 24,
    });
    expect(entry?.imageRef).toBeUndefined();
  });

  it('maps BOOLEAN_OPERATION node as icon', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '120:1230',
        name: 'Combined Icon',
        type: 'BOOLEAN_OPERATION',
        absoluteBoundingBox: { x: 0, y: 0, width: 20, height: 20 },
      }),
      null,
    );

    expect(entry?.mediaKind).toBe('icon');
  });

  it('maps RECTANGLE with IMAGE fill as image-fill', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '130:1310',
        name: 'Card Background',
        type: 'RECTANGLE',
        absoluteBoundingBox: { x: 0, y: 0, width: 320, height: 180 },
        fills: [
          {
            type: 'IMAGE',
            visible: true,
            imageRef: 'def456card',
            scaleMode: 'CROP',
          },
        ],
      }),
      '130:1300',
    );

    expect(entry).toMatchObject({
      nodeId: '130:1310',
      mediaKind: 'image-fill',
      imageRef: 'def456card',
      scaleMode: 'CROP',
      width: 320,
      height: 180,
    });
  });

  it('maps EMOJI fill as emoji mediaKind', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '120:1240',
        name: 'Emoji Badge',
        type: 'RECTANGLE',
        absoluteBoundingBox: { x: 0, y: 0, width: 32, height: 32 },
        fills: [
          {
            type: 'EMOJI',
            visible: true,
            imageRef: 'emoji-ref-1',
          },
        ],
      }),
      null,
    );

    expect(entry).toMatchObject({
      mediaKind: 'emoji',
      imageRef: 'emoji-ref-1',
    });
  });

  it('captures IMAGE fill with partial metadata when imageRef is missing', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '130:1320',
        name: 'Partial Image Fill',
        type: 'RECTANGLE',
        absoluteBoundingBox: { x: 0, y: 0, width: 100, height: 50 },
        fills: [
          {
            type: 'IMAGE',
            visible: true,
            scaleMode: 'TILE',
          },
        ],
      }),
      null,
    );

    expect(entry).toMatchObject({
      mediaKind: 'image-fill',
      scaleMode: 'TILE',
      width: 100,
      height: 50,
    });
    expect(entry?.imageRef).toBeUndefined();
  });

  it('returns null for non-media nodes', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '140:1410',
        name: 'Headline',
        type: 'TEXT',
        absoluteBoundingBox: { x: 16, y: 16, width: 200, height: 32 },
        fills: [
          {
            type: 'SOLID',
            visible: true,
            color: { r: 0, g: 0, b: 0, a: 1 },
          },
        ],
      }),
      null,
    );

    expect(entry).toBeNull();
  });

  it('returns null when bounding box is missing or zero-sized', () => {
    expect(mapFigmaMediaNode(buildNode({ type: 'VECTOR' }), null)).toBeNull();
    expect(
      mapFigmaMediaNode(
        buildNode({
          type: 'VECTOR',
          absoluteBoundingBox: { x: 0, y: 0, width: 0, height: 24 },
        }),
        null,
      ),
    ).toBeNull();
  });

  it('skips invisible IMAGE fills', () => {
    const entry = mapFigmaMediaNode(
      buildNode({
        id: '130:1330',
        name: 'Hidden Fill',
        type: 'RECTANGLE',
        absoluteBoundingBox: { x: 0, y: 0, width: 100, height: 50 },
        fills: [
          {
            type: 'IMAGE',
            visible: false,
            imageRef: 'hidden-ref',
          },
        ],
      }),
      null,
    );

    expect(entry).toBeNull();
  });
});
