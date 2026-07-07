import { resolveNavigationConflicts } from '../src/resolvers/navigation-conflict.resolver';

describe('resolveNavigationConflicts', () => {
  it('prefers instance_match over heuristic', () => {
    const results = resolveNavigationConflicts([
      {
        nodeId: '1:1',
        componentType: 'nav_bar',
        name: 'Header',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:1',
        componentType: 'menu',
        name: 'Header Menu',
        parentNodeId: null,
        classificationMethod: 'instance_match',
        componentId: '1:100',
      },
    ]);

    expect(results).toHaveLength(1);
    expect(results[0].componentType).toBe('menu');
  });

  it('resolves modal over dialog when both heuristic signals exist', () => {
    const results = resolveNavigationConflicts([
      {
        nodeId: '1:2',
        componentType: 'dialog',
        name: 'Overlay',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:2',
        componentType: 'modal',
        name: 'Overlay',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
    ]);

    expect(results).toHaveLength(1);
    expect(results[0].componentType).toBe('modal');
  });

  it('emits one record per nodeId', () => {
    const results = resolveNavigationConflicts([
      {
        nodeId: '1:3',
        componentType: 'card',
        name: 'Tile',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:4',
        componentType: 'tab',
        name: 'Tabs',
        parentNodeId: null,
        classificationMethod: 'instance_match',
      },
    ]);

    expect(results).toHaveLength(2);
  });
});
