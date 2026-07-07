import { resolveInstanceDefinitionMatch } from '../src/resolvers/instance-definition.resolver';

describe('resolveInstanceDefinitionMatch', () => {
  it('classifies design-system Button instance as button', () => {
    const match = resolveInstanceDefinitionMatch(
      {
        instanceNodeId: '100:1100',
        name: 'Primary Button',
        componentId: '100:3000',
        parentNodeId: '100:1000',
        overrides: [],
      },
      {
        componentNodeId: '100:3000',
        name: 'Button / Primary',
        nodeType: 'COMPONENT',
        key: 'button-primary',
      },
    );

    expect(match).toMatchObject({
      nodeId: '100:1100',
      componentType: 'button',
      componentId: '100:3000',
    });
  });

  it('classifies TextField instance as input_field', () => {
    const match = resolveInstanceDefinitionMatch(
      {
        instanceNodeId: '102:1100',
        name: 'Email Field',
        componentId: '102:3000',
        parentNodeId: '102:1000',
        overrides: [],
      },
      {
        componentNodeId: '102:3000',
        name: 'TextField / Email',
        nodeType: 'COMPONENT',
      },
    );

    expect(match).toMatchObject({
      nodeId: '102:1100',
      componentType: 'input_field',
    });
  });

  it('falls back to instance name when definition is outside subtree', () => {
    const match = resolveInstanceDefinitionMatch(
      {
        instanceNodeId: '200:1100',
        name: 'Submit Button',
        componentId: '999:3000',
        parentNodeId: '200:1000',
        overrides: [],
      },
      undefined,
    );

    expect(match).toMatchObject({
      nodeId: '200:1100',
      componentType: 'button',
    });
  });

  it('boosts button confidence from TEXT override', () => {
    const match = resolveInstanceDefinitionMatch(
      {
        instanceNodeId: '200:1200',
        name: 'Action',
        componentId: '200:4000',
        parentNodeId: '200:1000',
        overrides: [{ propertyName: 'Label', type: 'TEXT', value: 'Submit' }],
      },
      {
        componentNodeId: '200:4000',
        name: 'Action',
        nodeType: 'COMPONENT',
      },
    );

    expect(match?.componentType).toBe('button');
  });
});
