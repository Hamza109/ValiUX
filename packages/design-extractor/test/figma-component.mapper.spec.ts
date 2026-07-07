import {
  mapFigmaComponentDefinition,
  mapFigmaComponentInstance,
} from '../src/mappers/figma-component.mapper';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

function buildNode(overrides: Partial<FigmaNodeDocument> = {}): FigmaNodeDocument {
  return {
    id: '1:100',
    name: 'Node',
    type: 'RECTANGLE',
    ...overrides,
  };
}

describe('mapFigmaComponentInstance', () => {
  it('maps INSTANCE with componentId and property overrides', () => {
    const entry = mapFigmaComponentInstance(
      buildNode({
        id: '210:2110',
        name: 'Card / Default',
        type: 'INSTANCE',
        componentId: '210:3000',
        componentProperties: {
          'Title#210:1': { type: 'TEXT', value: 'Welcome back' },
          'ShowIcon#210:2': { type: 'BOOLEAN', value: true },
          'Avatar#210:3': { type: 'INSTANCE_SWAP', value: '210:3050' },
        },
      }),
      '210:2100',
    );

    expect(entry).toMatchObject({
      instanceNodeId: '210:2110',
      name: 'Card / Default',
      componentId: '210:3000',
      parentNodeId: '210:2100',
      overrides: [
        { propertyName: 'Title#210:1', type: 'TEXT', value: 'Welcome back' },
        { propertyName: 'ShowIcon#210:2', type: 'BOOLEAN', value: true },
        { propertyName: 'Avatar#210:3', type: 'INSTANCE_SWAP', value: '210:3050' },
      ],
    });
  });

  it('returns null for INSTANCE without componentId', () => {
    expect(
      mapFigmaComponentInstance(
        buildNode({
          id: '210:2120',
          name: 'Detached Instance',
          type: 'INSTANCE',
        }),
        '210:2100',
      ),
    ).toBeNull();
  });

  it('returns null for non-INSTANCE nodes', () => {
    expect(mapFigmaComponentInstance(buildNode({ type: 'FRAME' }), null)).toBeNull();
  });
});

describe('mapFigmaComponentDefinition', () => {
  it('maps COMPONENT with key and description', () => {
    const entry = mapFigmaComponentDefinition(
      buildNode({
        id: '220:2300',
        name: 'Button',
        type: 'COMPONENT',
        key: 'a1b2c3d4e5f6',
        description: 'Primary action button',
      }),
    );

    expect(entry).toMatchObject({
      componentNodeId: '220:2300',
      name: 'Button',
      nodeType: 'COMPONENT',
      key: 'a1b2c3d4e5f6',
      description: 'Primary action button',
    });
  });

  it('maps COMPONENT_SET as definition', () => {
    const entry = mapFigmaComponentDefinition(
      buildNode({
        id: '220:2400',
        name: 'Button Set',
        type: 'COMPONENT_SET',
        key: 'setkey789abc',
      }),
    );

    expect(entry).toMatchObject({
      componentNodeId: '220:2400',
      name: 'Button Set',
      nodeType: 'COMPONENT_SET',
      key: 'setkey789abc',
    });
  });

  it('maps variant COMPONENT with variantSetNodeId', () => {
    const entry = mapFigmaComponentDefinition(
      buildNode({
        id: '220:2401',
        name: 'State=Default',
        type: 'COMPONENT',
        key: 'variant-default',
      }),
      '220:2400',
    );

    expect(entry).toMatchObject({
      componentNodeId: '220:2401',
      nodeType: 'COMPONENT',
      variantSetNodeId: '220:2400',
    });
  });

  it('returns null for non-component nodes', () => {
    expect(mapFigmaComponentDefinition(buildNode({ type: 'FRAME' }))).toBeNull();
  });
});
