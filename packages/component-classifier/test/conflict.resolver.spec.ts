import { resolveConflicts } from '../src/resolvers/conflict.resolver';

describe('resolveConflicts', () => {
  it('prefers instance_match over heuristic for the same node', () => {
    const results = resolveConflicts([
      {
        nodeId: '1:1',
        componentType: 'button',
        name: 'Heuristic Button',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:1',
        componentType: 'input_field',
        name: 'Instance Input',
        parentNodeId: null,
        classificationMethod: 'instance_match',
        componentId: '1:100',
      },
    ]);

    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      nodeId: '1:1',
      componentType: 'input_field',
      classificationMethod: 'instance_match',
    });
  });

  it('skips ambiguous dual heuristic signals for the same node', () => {
    const results = resolveConflicts([
      {
        nodeId: '1:2',
        componentType: 'button',
        name: 'Submit Input Button',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:2',
        componentType: 'input_field',
        name: 'Submit Input Button',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
    ]);

    expect(results).toHaveLength(0);
  });

  it('emits exactly one record per nodeId', () => {
    const results = resolveConflicts([
      {
        nodeId: '1:3',
        componentType: 'button',
        name: 'CTA',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:4',
        componentType: 'input_field',
        name: 'Email',
        parentNodeId: null,
        classificationMethod: 'instance_match',
      },
    ]);

    expect(results).toHaveLength(2);
    expect(new Set(results.map((entry) => entry.nodeId)).size).toBe(2);
  });
});
