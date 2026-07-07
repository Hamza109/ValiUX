import { mapFigmaBoundVariables } from '../src/mappers/figma-bound-variables.mapper';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

function buildNode(overrides: Partial<FigmaNodeDocument> = {}): FigmaNodeDocument {
  return {
    id: '1:100',
    name: 'Node',
    type: 'RECTANGLE',
    ...overrides,
  };
}

describe('mapFigmaBoundVariables', () => {
  it('maps single boundVariables alias to VariableBindingEntry', () => {
    const entries = mapFigmaBoundVariables(
      buildNode({
        id: '200:2010',
        boundVariables: {
          characters: {
            type: 'VARIABLE_ALIAS',
            id: 'VariableID:200:3',
          },
        },
      }),
    );

    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      nodeId: '200:2010',
      propertyPath: 'characters',
      variableId: 'VariableID:200:3',
    });
    expect(entries[0].resolvedValue).toBeUndefined();
  });

  it('maps array boundVariables with indexed property paths', () => {
    const entries = mapFigmaBoundVariables(
      buildNode({
        id: '200:2010',
        boundVariables: {
          fills: [
            {
              type: 'VARIABLE_ALIAS',
              id: 'VariableID:200:1',
              resolvedValue: { r: 0.2, g: 0.4, b: 0.9, a: 1 },
              collectionId: 'VariableCollectionId:200:10',
            },
          ],
          strokes: [
            {
              type: 'VARIABLE_ALIAS',
              id: 'VariableID:200:2',
            },
          ],
        },
      }),
    );

    expect(entries).toHaveLength(2);

    const fillBinding = entries.find((entry) => entry.propertyPath === 'fills[0]');
    expect(fillBinding).toMatchObject({
      nodeId: '200:2010',
      variableId: 'VariableID:200:1',
      collectionId: 'VariableCollectionId:200:10',
      resolvedValue: { r: 0.2, g: 0.4, b: 0.9, a: 1 },
    });

    const strokeBinding = entries.find((entry) => entry.propertyPath === 'strokes[0]');
    expect(strokeBinding).toMatchObject({
      nodeId: '200:2010',
      variableId: 'VariableID:200:2',
    });
  });

  it('returns empty array when boundVariables is absent', () => {
    expect(mapFigmaBoundVariables(buildNode())).toEqual([]);
  });

  it('returns empty array when node id is missing', () => {
    expect(
      mapFigmaBoundVariables(
        buildNode({
          id: '',
          boundVariables: {
            fills: [{ type: 'VARIABLE_ALIAS', id: 'VariableID:1' }],
          },
        }),
      ),
    ).toEqual([]);
  });

  it('skips invalid alias entries in arrays', () => {
    const entries = mapFigmaBoundVariables(
      buildNode({
        boundVariables: {
          fills: [
            { type: 'VARIABLE_ALIAS', id: 'VariableID:valid' },
            { type: 'VARIABLE_ALIAS', id: '' },
            null as unknown as { type: string; id: string },
          ],
        },
      }),
    );

    expect(entries).toHaveLength(1);
    expect(entries[0].variableId).toBe('VariableID:valid');
  });
});
