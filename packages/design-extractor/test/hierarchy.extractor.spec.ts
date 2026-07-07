import * as fs from 'fs';
import * as path from 'path';

import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import {
  EXTRACTION_EMPTY_DOCUMENT,
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../src/errors/extraction-error.codes';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';
import type { ExtractionInput } from '../src/types/extraction.types';

const fixturesDir = path.join(__dirname, 'fixtures');

function loadFixture(name: string): FigmaNodeDocument {
  return JSON.parse(fs.readFileSync(path.join(fixturesDir, name), 'utf-8')) as FigmaNodeDocument;
}

function buildInput(
  document: FigmaNodeDocument | null,
  targetNodeId = document?.id ?? '1:100',
): ExtractionInput {
  return {
    fileId: 'test-file-id',
    targetNodeId,
    rootDocument: document,
  };
}

describe('extractHierarchy', () => {
  describe('happy path — nested frames and groups', () => {
    const document = loadFixture('nested-frames-groups.json');

    it('returns success with six hierarchy nodes', () => {
      const result = extractHierarchy(buildInput(document));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.hierarchy.fileId).toBe('test-file-id');
      expect(result.hierarchy.rootNodeId).toBe('1:100');
      expect(result.hierarchy.nodes).toHaveLength(6);
      expect(result.hierarchy.extractedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('includes only FRAME and GROUP node types', () => {
      const result = extractHierarchy(buildInput(document));
      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const types = result.hierarchy.nodes.map((node) => node.type);
      expect(types.every((type) => type === 'FRAME' || type === 'GROUP')).toBe(true);
      expect(types).toEqual([
        'FRAME',
        'GROUP',
        'FRAME',
        'GROUP',
        'FRAME',
        'FRAME',
      ]);
    });

    it('preserves parent-child integrity', () => {
      const result = extractHierarchy(buildInput(document));
      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const nodeMap = new Map(result.hierarchy.nodes.map((node) => [node.id, node]));
      const root = nodeMap.get('1:100');

      expect(root?.parentId).toBeNull();
      expect(root?.childIds).toEqual(['1:110', '1:120']);

      for (const node of result.hierarchy.nodes) {
        if (node.parentId) {
          const parent = nodeMap.get(node.parentId);
          expect(parent).toBeDefined();
          expect(parent?.childIds).toContain(node.id);
        }
      }
    });

    it('preserves sibling order from source children array', () => {
      const result = extractHierarchy(buildInput(document));
      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const headerGroup = result.hierarchy.nodes.find((node) => node.id === '1:110');
      expect(headerGroup?.childIds).toEqual(['1:112']);

      const contentGroup = result.hierarchy.nodes.find((node) => node.id === '1:120');
      expect(contentGroup?.childIds).toEqual(['1:121', '1:123']);
    });

    it('computes correct depth values', () => {
      const result = extractHierarchy(buildInput(document));
      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const depths = Object.fromEntries(
        result.hierarchy.nodes.map((node) => [node.id, node.depth]),
      );

      expect(depths).toEqual({
        '1:100': 0,
        '1:110': 1,
        '1:112': 2,
        '1:120': 1,
        '1:121': 2,
        '1:123': 2,
      });
    });
  });

  describe('empty frame', () => {
    it('succeeds with root-only hierarchy', () => {
      const document = loadFixture('empty-frame.json');
      const result = extractHierarchy(buildInput(document, '2:200'));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.hierarchy.nodes).toHaveLength(1);
      expect(result.hierarchy.nodes[0]).toMatchObject({
        id: '2:200',
        name: 'Empty Frame',
        type: 'FRAME',
        parentId: null,
        childIds: [],
        depth: 0,
      });
    });
  });

  describe('single group root', () => {
    it('succeeds with group as extraction root', () => {
      const document = loadFixture('single-group.json');
      const result = extractHierarchy(buildInput(document, '4:400'));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.hierarchy.rootNodeId).toBe('4:400');
      expect(result.hierarchy.nodes).toHaveLength(1);
      expect(result.hierarchy.nodes[0].type).toBe('GROUP');
    });
  });

  describe('error paths', () => {
    it('returns EXTRACTION_ROOT_NOT_FOUND when root document is null', () => {
      const result = extractHierarchy(buildInput(null, '9:999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.nodeId).toBe('9:999');
    });

    it('returns EXTRACTION_ROOT_NOT_FOUND when root id does not match target', () => {
      const document = loadFixture('empty-frame.json');
      const result = extractHierarchy(buildInput(document, '2:999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
    });

    it('returns EXTRACTION_MALFORMED_NODE for nodes missing required fields', () => {
      const document = loadFixture('malformed-node.json');
      const result = extractHierarchy(buildInput(document, '3:300'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_MALFORMED_NODE);
    });

    it('returns EXTRACTION_EMPTY_DOCUMENT when root is not a frame or group', () => {
      const document: FigmaNodeDocument = {
        id: '5:500',
        name: 'Plain Text',
        type: 'TEXT',
      };
      const result = extractHierarchy(buildInput(document, '5:500'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_EMPTY_DOCUMENT);
    });
  });

  describe('node id normalization', () => {
    it('accepts hyphen-form target node id', () => {
      const document = loadFixture('empty-frame.json');
      const result = extractHierarchy({
        fileId: 'test-file-id',
        targetNodeId: '2-200',
        rootDocument: document,
      });

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.hierarchy.rootNodeId).toBe('2:200');
      expect(result.hierarchy.nodes[0].id).toBe('2:200');
    });
  });
});
