import { resolveMediaJoin } from '../src/resolvers/media-join.resolver';

describe('resolveMediaJoin', () => {
  it('maps image and image-fill to image', () => {
    expect(
      resolveMediaJoin({
        nodeId: '1:1',
        name: 'Photo',
        parentNodeId: null,
        mediaKind: 'image',
        width: 100,
        height: 100,
      }),
    ).toMatchObject({ nodeId: '1:1', componentType: 'image' });

    expect(
      resolveMediaJoin({
        nodeId: '1:2',
        name: 'Fill',
        parentNodeId: null,
        mediaKind: 'image-fill',
        width: 100,
        height: 100,
      }),
    ).toMatchObject({ componentType: 'image' });
  });

  it('maps icon media kind to icon', () => {
    expect(
      resolveMediaJoin({
        nodeId: '1:3',
        name: 'Glyph',
        parentNodeId: null,
        mediaKind: 'icon',
        width: 24,
        height: 24,
      }),
    ).toMatchObject({ componentType: 'icon' });
  });

  it('skips emoji media kind', () => {
    expect(
      resolveMediaJoin({
        nodeId: '1:4',
        name: 'Smile',
        parentNodeId: null,
        mediaKind: 'emoji',
        width: 16,
        height: 16,
      }),
    ).toBeNull();
  });
});
