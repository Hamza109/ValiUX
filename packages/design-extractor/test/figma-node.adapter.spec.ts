import * as fs from 'fs';
import * as path from 'path';

import { toExtractionInput } from '../src/adapters/figma-node.adapter';
import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';

const fixturesDir = path.join(__dirname, 'fixtures');

function loadFixture(name: string): FigmaNodeDocument {
  return JSON.parse(fs.readFileSync(path.join(fixturesDir, name), 'utf-8')) as FigmaNodeDocument;
}

describe('toExtractionInput', () => {
  it('maps fetchFigmaFileNodes response shape to ExtractionInput', () => {
    const document = loadFixture('nested-frames-groups.json');
    const nodesResponse = {
      nodes: {
        '1:100': { document },
      },
    };

    const input = toExtractionInput('abc123', '1:100', nodesResponse);

    expect(input.fileId).toBe('abc123');
    expect(input.targetNodeId).toBe('1:100');
    expect(input.rootDocument).toBe(document);
  });

  it('normalizes hyphen-form target node id for lookup and output', () => {
    const document = loadFixture('empty-frame.json');
    const nodesResponse = {
      nodes: {
        '2:200': { document },
      },
    };

    const input = toExtractionInput('abc123', '2-200', nodesResponse);

    expect(input.targetNodeId).toBe('2:200');
    expect(input.rootDocument).toBe(document);
  });

  it('falls back to raw target id key when colon key is absent', () => {
    const document = loadFixture('single-group.json');
    const nodesResponse = {
      nodes: {
        '4-400': { document },
      },
    };

    const input = toExtractionInput('abc123', '4-400', nodesResponse);

    expect(input.targetNodeId).toBe('4:400');
    expect(input.rootDocument).toBe(document);
  });

  it('sets rootDocument to null when node entry is missing', () => {
    const input = toExtractionInput('abc123', '1:999', { nodes: {} });

    expect(input.rootDocument).toBeNull();
  });

  it('integrates with extractHierarchy for end-to-end fixture flow', () => {
    const document = loadFixture('nested-frames-groups.json');
    const input = toExtractionInput('file-key', '1:100', {
      nodes: { '1:100': { document } },
    });
    const result = extractHierarchy(input);

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    expect(result.hierarchy.nodes).toHaveLength(6);
  });
});
