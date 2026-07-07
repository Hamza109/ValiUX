import * as fs from 'fs';
import * as path from 'path';

import { extractMedia, deriveHasConstraints } from '../src/extractors/media.extractor';
import { extractLayout } from '../src/extractors/layout.extractor';
import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import { extractDesign } from '../src/extractors/design.extractor';
import { EXTRACTION_ROOT_NOT_FOUND } from '../src/errors/extraction-error.codes';
import type { DesignHierarchy } from '../src/types/hierarchy.types';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';
import type { LayoutDataset } from '../src/types/layout.types';
import type { MediaExtractionInput } from '../src/types/media-extraction.types';

const fixturesDir = path.join(__dirname, 'fixtures');

function loadFixture(name: string): FigmaNodeDocument {
  return JSON.parse(fs.readFileSync(path.join(fixturesDir, name), 'utf-8')) as FigmaNodeDocument;
}

function buildHierarchy(
  document: FigmaNodeDocument,
  rootNodeId = document.id,
): DesignHierarchy {
  const hierarchyResult = extractHierarchy({
    fileId: 'test-file-id',
    targetNodeId: rootNodeId,
    rootDocument: document,
  });

  if (!hierarchyResult.success) {
    throw new Error(`Failed to build hierarchy fixture: ${hierarchyResult.error.message}`);
  }

  return hierarchyResult.hierarchy;
}

function buildMediaInput(
  document: FigmaNodeDocument | null,
  hierarchy: DesignHierarchy,
  rootNodeId = hierarchy.rootNodeId,
  layout?: LayoutDataset,
): MediaExtractionInput {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    rootDocument: document,
    hierarchy,
    layout,
  };
}

describe('extractMedia', () => {
  describe('image and icon nodes — US-014 AC1', () => {
    const document = loadFixture('image-and-icon-nodes.json');
    const hierarchy = buildHierarchy(document, '120:1200');

    it('captures image and icon media entries with metadata', () => {
      const result = extractMedia(buildMediaInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries).toHaveLength(2);
      expect(result.dataset.fileId).toBe('test-file-id');
      expect(result.dataset.rootNodeId).toBe('120:1200');
      expect(result.dataset.hierarchyRootNodeId).toBe('120:1200');
      expect(result.dataset.extractedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      const heroImage = result.dataset.entries.find((entry) => entry.nodeId === '120:1210');
      expect(heroImage).toMatchObject({
        name: 'Hero Image',
        parentNodeId: '120:1200',
        mediaKind: 'image',
        width: 343,
        height: 120,
        imageRef: 'abc123hero',
        scaleMode: 'FILL',
        exportSettings: [{ suffix: '', format: 'PNG', constraint: { type: 'SCALE', value: 2 } }],
      });
      expect(heroImage).not.toHaveProperty('constraints');

      const searchIcon = result.dataset.entries.find((entry) => entry.nodeId === '120:1220');
      expect(searchIcon).toMatchObject({
        name: 'Search Icon',
        mediaKind: 'icon',
        width: 24,
        height: 24,
      });
    });
  });

  describe('image-fill rectangle', () => {
    const document = loadFixture('image-fill-rectangle.json');
    const hierarchy = buildHierarchy(document, '130:1300');

    it('captures RECTANGLE with IMAGE fill as image-fill mediaKind', () => {
      const result = extractMedia(buildMediaInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries).toHaveLength(1);
      expect(result.dataset.entries[0]).toMatchObject({
        nodeId: '130:1310',
        mediaKind: 'image-fill',
        imageRef: 'def456card',
        scaleMode: 'CROP',
        width: 320,
        height: 180,
      });
    });
  });

  describe('layout join — US-014 AC2', () => {
    const document = loadFixture('constrained-image-with-layout.json');
    const hierarchy = buildHierarchy(document, '150:1500');

    it('sets hasConstraints via US-013 layout join without duplicating constraints', () => {
      const layoutResult = extractLayout({
        fileId: 'test-file-id',
        rootNodeId: '150:1500',
        rootDocument: document,
        hierarchy,
      });

      expect(layoutResult.success).toBe(true);
      if (!layoutResult.success) {
        return;
      }

      const mediaResult = extractMedia(
        buildMediaInput(document, hierarchy, '150:1500', layoutResult.dataset),
      );

      expect(mediaResult.success).toBe(true);
      if (!mediaResult.success) {
        return;
      }

      expect(mediaResult.dataset.layoutRootNodeId).toBe('150:1500');

      const pinnedImage = mediaResult.dataset.entries.find((entry) => entry.nodeId === '150:1510');
      expect(pinnedImage?.hasConstraints).toBe(true);
      expect(pinnedImage).not.toHaveProperty('constraints');

      const bottomIcon = mediaResult.dataset.entries.find((entry) => entry.nodeId === '150:1520');
      expect(bottomIcon?.hasConstraints).toBe(true);

      const unconstrainedIcon = mediaResult.dataset.entries.find(
        (entry) => entry.nodeId === '150:1530',
      );
      expect(unconstrainedIcon?.hasConstraints).toBe(false);

      const layoutEntry = layoutResult.dataset.entries.find((entry) => entry.nodeId === '150:1510');
      expect(layoutEntry?.constraints).toEqual({ horizontal: 'LEFT_RIGHT', vertical: 'TOP' });
    });

    it('omits hasConstraints when layout dataset is not provided', () => {
      const result = extractMedia(buildMediaInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      for (const entry of result.dataset.entries) {
        expect(entry.hasConstraints).toBeUndefined();
      }
      expect(result.dataset.layoutRootNodeId).toBeUndefined();
    });
  });

  describe('deriveHasConstraints', () => {
    it('returns false when layout is undefined', () => {
      expect(deriveHasConstraints('150:1510')).toBe(false);
    });
  });

  describe('empty dataset — US-014 AC3', () => {
    const document = loadFixture('no-media-nodes.json');
    const hierarchy = buildHierarchy(document, '140:1400');

    it('returns success with empty entries when no media nodes exist', () => {
      const result = extractMedia(buildMediaInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries).toEqual([]);
      expect(result.dataset.rootNodeId).toBe('140:1400');
    });
  });

  describe('error paths', () => {
    it('returns EXTRACTION_ROOT_NOT_FOUND for null rootDocument', () => {
      const document = loadFixture('image-and-icon-nodes.json');
      const hierarchy = buildHierarchy(document, '120:1200');
      const result = extractMedia(buildMediaInput(null, hierarchy, '120:1200'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.nodeId).toBe('120:1200');
    });

    it('fails when hierarchy rootNodeId does not match extraction rootNodeId', () => {
      const document = loadFixture('image-and-icon-nodes.json');
      const hierarchy = buildHierarchy(document, '120:1200');
      const result = extractMedia(buildMediaInput(document, hierarchy, '120:9999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.message).toContain('does not match');
    });
  });

  describe('cross-story — hierarchy → layout → media', () => {
    it('runs the full extraction pipeline on constrained media fixture', () => {
      const document = loadFixture('constrained-image-with-layout.json');

      const hierarchyResult = extractHierarchy({
        fileId: 'test-file-id',
        targetNodeId: '150:1500',
        rootDocument: document,
      });

      expect(hierarchyResult.success).toBe(true);
      if (!hierarchyResult.success) {
        return;
      }

      const layoutResult = extractLayout({
        fileId: 'test-file-id',
        rootNodeId: hierarchyResult.hierarchy.rootNodeId,
        rootDocument: document,
        hierarchy: hierarchyResult.hierarchy,
      });

      expect(layoutResult.success).toBe(true);
      if (!layoutResult.success) {
        return;
      }

      const mediaResult = extractMedia({
        fileId: 'test-file-id',
        rootNodeId: hierarchyResult.hierarchy.rootNodeId,
        rootDocument: document,
        hierarchy: hierarchyResult.hierarchy,
        layout: layoutResult.dataset,
      });

      expect(mediaResult.success).toBe(true);
      if (!mediaResult.success) {
        return;
      }

      expect(mediaResult.dataset.hierarchyRootNodeId).toBe(hierarchyResult.hierarchy.rootNodeId);
      expect(mediaResult.dataset.entries.length).toBe(3);

      const constrainedEntries = mediaResult.dataset.entries.filter(
        (entry) => entry.hasConstraints,
      );
      expect(constrainedEntries).toHaveLength(2);

      for (const entry of mediaResult.dataset.entries) {
        expect(entry).not.toHaveProperty('constraints');
      }
    });

    it('includes media in extractDesign composer output', () => {
      const document = loadFixture('image-and-icon-nodes.json');
      const result = extractDesign({
        fileId: 'test-file-id',
        targetNodeId: '120:1200',
        rootDocument: document,
      });

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.media.entries).toHaveLength(2);
      expect(result.media.layoutRootNodeId).toBe(result.layout.rootNodeId);
      expect(result.media.entries[0]).not.toHaveProperty('constraints');
    });
  });
});
