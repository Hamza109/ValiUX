import * as fs from 'fs';
import * as path from 'path';

import { resolveContrastPairs } from '../src/resolvers/contrast-pair.resolver';
import { extractColors } from '../src/extractors/color.extractor';
import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

const fixturesDir = path.join(__dirname, 'fixtures');

function loadFixture(name: string): FigmaNodeDocument {
  return JSON.parse(fs.readFileSync(path.join(fixturesDir, name), 'utf-8')) as FigmaNodeDocument;
}

function extractEntriesFromFixture(fixtureName: string, rootNodeId: string) {
  const document = loadFixture(fixtureName);
  const hierarchyResult = extractHierarchy({
    fileId: 'test-file-id',
    targetNodeId: rootNodeId,
    rootDocument: document,
  });

  if (!hierarchyResult.success) {
    throw new Error(hierarchyResult.error.message);
  }

  const colorResult = extractColors({
    fileId: 'test-file-id',
    rootNodeId,
    rootDocument: document,
    hierarchy: hierarchyResult.hierarchy,
  });

  if (!colorResult.success) {
    throw new Error(colorResult.error.message);
  }

  return { document, entries: colorResult.dataset.entries };
}

describe('resolveContrastPairs', () => {
  it('produces text-on-background pair for TEXT on FRAME background', () => {
    const { document, entries } = extractEntriesFromFixture('text-on-background.json', '50:500');
    const pairs = resolveContrastPairs(entries, document);

    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({
      pairId: '50:510__on__50:500',
      textNodeId: '50:510',
      foregroundNodeId: '50:510',
      backgroundNodeId: '50:500',
      pairType: 'text-on-background',
      foregroundColor: { hex: '#1A1A1A' },
      backgroundColor: { hex: '#FFFFFF' },
    });
  });

  it('returns no pairs when ancestors have no resolvable solid background', () => {
    const document: FigmaNodeDocument = {
      id: '80:800',
      name: 'Root',
      type: 'FRAME',
      children: [
        {
          id: '80:810',
          name: 'Floating Text',
          type: 'TEXT',
          fills: [
            {
              type: 'SOLID',
              visible: true,
              color: { r: 0, g: 0, b: 0, a: 1 },
            },
          ],
        },
      ],
    };

    const entries = [
      {
        nodeId: '80:810',
        name: 'Floating Text',
        parentNodeId: '80:800',
        usage: 'text' as const,
        color: { hex: '#000000', rgba: { r: 0, g: 0, b: 0, a: 1 }, opacity: 1 },
        paintIndex: 0,
        paintType: 'SOLID',
      },
    ];

    const pairs = resolveContrastPairs(entries, document);
    expect(pairs).toEqual([]);
  });

  it('skips contrast pairs when ancestor background is gradient only', () => {
    const document: FigmaNodeDocument = {
      id: '90:900',
      name: 'Gradient Frame',
      type: 'FRAME',
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          visible: true,
        },
      ],
      children: [
        {
          id: '90:910',
          name: 'Label',
          type: 'TEXT',
          fills: [
            {
              type: 'SOLID',
              visible: true,
              color: { r: 0, g: 0, b: 0, a: 1 },
            },
          ],
        },
      ],
    };

    const entries = [
      {
        nodeId: '90:910',
        name: 'Label',
        parentNodeId: '90:900',
        usage: 'text' as const,
        color: { hex: '#000000', rgba: { r: 0, g: 0, b: 0, a: 1 }, opacity: 1 },
        paintIndex: 0,
        paintType: 'SOLID',
      },
      {
        nodeId: '90:900',
        name: 'Gradient Frame',
        parentNodeId: null,
        usage: 'fill' as const,
        paintIndex: 0,
        paintType: 'GRADIENT_LINEAR',
      },
    ];

    const pairs = resolveContrastPairs(entries, document);
    expect(pairs).toEqual([]);
  });
});
