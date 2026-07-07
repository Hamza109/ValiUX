import { discoverTopLevelFrames, normalizeNodeId, type FigmaDocumentNode } from './figma-frame.discovery';

describe('discoverTopLevelFrames', () => {
  const multiPageDocument: FigmaDocumentNode = {
    id: '0:0',
    name: 'Document',
    type: 'DOCUMENT',
    children: [
      {
        id: '0:1',
        name: 'Mobile',
        type: 'CANVAS',
        children: [
          { id: '1:2', name: 'Login Screen', type: 'FRAME' },
          { id: '1:3', name: 'Signup', type: 'FRAME' },
          { id: '1:4', name: 'Header Group', type: 'GROUP' },
          {
            id: '1:5',
            name: 'Nested Frame',
            type: 'FRAME',
            children: [{ id: '1:6', name: 'Inner', type: 'FRAME' }],
          },
        ],
      },
      {
        id: '0:2',
        name: 'Desktop',
        type: 'CANVAS',
        children: [{ id: '2-10', name: 'Dashboard', type: 'FRAME' }],
      },
      {
        id: '0:3',
        name: 'Empty Page',
        type: 'CANVAS',
        children: [{ id: '3:1', name: 'Note', type: 'TEXT' }],
      },
    ],
  };

  it('collects direct FRAME children across multiple pages', () => {
    const frames = discoverTopLevelFrames(multiPageDocument);

    expect(frames).toHaveLength(4);
    expect(frames).toEqual(
      expect.arrayContaining([
        { id: '1:2', name: 'Login Screen', pageName: 'Mobile' },
        { id: '1:3', name: 'Signup', pageName: 'Mobile' },
        { id: '1:5', name: 'Nested Frame', pageName: 'Mobile' },
        { id: '2:10', name: 'Dashboard', pageName: 'Desktop' },
      ]),
    );
  });

  it('excludes nested frames inside other frames', () => {
    const frames = discoverTopLevelFrames(multiPageDocument);
    expect(frames.find((frame) => frame.id === '1:6')).toBeUndefined();
  });

  it('excludes non-FRAME direct children', () => {
    const frames = discoverTopLevelFrames(multiPageDocument);
    expect(frames.find((frame) => frame.id === '1:4')).toBeUndefined();
    expect(frames.find((frame) => frame.name === 'Note')).toBeUndefined();
  });

  it('returns empty array when document has no pages', () => {
    expect(discoverTopLevelFrames({ id: '0:0', name: 'Doc', type: 'DOCUMENT' })).toEqual([]);
  });

  it('returns empty array when all pages have no frames', () => {
    const doc: FigmaDocumentNode = {
      id: '0:0',
      name: 'Document',
      type: 'DOCUMENT',
      children: [
        {
          id: '0:1',
          name: 'Blank',
          type: 'CANVAS',
          children: [{ id: '1:1', name: 'Rectangle', type: 'RECTANGLE' }],
        },
      ],
    };
    expect(discoverTopLevelFrames(doc)).toEqual([]);
  });
});

describe('normalizeNodeId', () => {
  it('converts hyphen form to colon form', () => {
    expect(normalizeNodeId('1-234')).toBe('1:234');
  });

  it('preserves colon form', () => {
    expect(normalizeNodeId('1:234')).toBe('1:234');
  });
});
