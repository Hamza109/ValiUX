import { resolveContentConflicts } from '../src/resolvers/content-conflict.resolver';

describe('resolveContentConflicts', () => {
  it('prefers instance_match over media_join', () => {
    const results = resolveContentConflicts([
      {
        nodeId: '1:1',
        componentType: 'image',
        name: 'Profile',
        parentNodeId: null,
        classificationMethod: 'media_join',
      },
      {
        nodeId: '1:1',
        componentType: 'avatar',
        name: 'Profile Avatar',
        parentNodeId: null,
        classificationMethod: 'instance_match',
        componentId: '1:100',
      },
    ]);

    expect(results).toHaveLength(1);
    expect(results[0].componentType).toBe('avatar');
  });

  it('prefers media_join over heuristic', () => {
    const results = resolveContentConflicts([
      {
        nodeId: '1:2',
        componentType: 'image',
        name: 'Hero',
        parentNodeId: null,
        classificationMethod: 'heuristic',
      },
      {
        nodeId: '1:2',
        componentType: 'image',
        name: 'Hero',
        parentNodeId: null,
        classificationMethod: 'media_join',
      },
    ]);

    expect(results[0].classificationMethod).toBe('media_join');
  });
});
