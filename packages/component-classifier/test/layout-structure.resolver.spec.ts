import { resolveLayoutStructureSignal, resolveOverlayLayoutSignal } from '../src/resolvers/layout-structure.resolver';

describe('layout-structure.resolver', () => {
  const nodeById = new Map([
    [
      '1:0',
      {
        id: '1:0',
        name: 'Tabs',
        type: 'FRAME' as const,
        parentId: null,
        childIds: ['1:1', '1:2', '1:3'],
        depth: 0,
      },
    ],
    [
      '1:1',
      {
        id: '1:1',
        name: 'Tab Active',
        type: 'FRAME' as const,
        parentId: '1:0',
        childIds: [],
        depth: 1,
      },
    ],
    [
      '1:2',
      {
        id: '1:2',
        name: 'Tab Default',
        type: 'FRAME' as const,
        parentId: '1:0',
        childIds: [],
        depth: 1,
      },
    ],
    [
      '1:3',
      {
        id: '1:3',
        name: 'Tab Inactive',
        type: 'FRAME' as const,
        parentId: '1:0',
        childIds: [],
        depth: 1,
      },
    ],
  ]);

  it('detects tab structure from horizontal auto-layout with tab children', () => {
    const node = nodeById.get('1:0')!;
    const layoutEntry = {
      nodeId: '1:0',
      name: 'Tabs',
      parentNodeId: null,
      x: 0,
      y: 0,
      width: 300,
      height: 48,
      autoLayout: {
        layoutMode: 'HORIZONTAL' as const,
        paddingTop: 0,
        paddingRight: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        itemSpacing: 8,
      },
    };

    expect(
      resolveLayoutStructureSignal(node, layoutEntry, undefined, nodeById),
    ).toBe('tab');
  });

  it('detects modal overlay from large parent coverage', () => {
    const childLayout = {
      nodeId: '2:1',
      name: 'Overlay',
      parentNodeId: '2:0',
      x: 0,
      y: 0,
      width: 360,
      height: 780,
    };
    const parentLayout = {
      nodeId: '2:0',
      name: 'Screen',
      parentNodeId: null,
      x: 0,
      y: 0,
      width: 375,
      height: 812,
    };

    expect(resolveOverlayLayoutSignal(childLayout, parentLayout, 'Overlay')).toBe(
      'modal',
    );
  });

  it('detects dialog from smaller centered overlay', () => {
    const childLayout = {
      nodeId: '3:1',
      name: 'Prompt',
      parentNodeId: '3:0',
      x: 40,
      y: 200,
      width: 280,
      height: 200,
    };
    const parentLayout = {
      nodeId: '3:0',
      name: 'Screen',
      parentNodeId: null,
      x: 0,
      y: 0,
      width: 375,
      height: 812,
    };

    expect(resolveOverlayLayoutSignal(childLayout, parentLayout, 'Prompt Dialog')).toBe(
      'dialog',
    );
  });
});
