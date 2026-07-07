import * as fs from 'fs';
import * as path from 'path';

import { extractLayout } from '../src/extractors/layout.extractor';
import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import {
  EXTRACTION_ROOT_NOT_FOUND,
} from '../src/errors/extraction-error.codes';
import type { DesignHierarchy } from '../src/types/hierarchy.types';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';
import type { LayoutExtractionInput } from '../src/types/layout-extraction.types';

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

function buildLayoutInput(
  document: FigmaNodeDocument | null,
  hierarchy: DesignHierarchy,
  rootNodeId = hierarchy.rootNodeId,
): LayoutExtractionInput {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    rootDocument: document,
    hierarchy,
  };
}

describe('extractLayout', () => {
  describe('auto-layout fixture — US-013 AC1', () => {
    const document = loadFixture('auto-layout-frame.json');
    const hierarchy = buildHierarchy(document, '80:800');

    it('captures position, dimensions, padding, spacing, alignment, and auto layout', () => {
      const result = extractLayout(buildLayoutInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries.length).toBeGreaterThanOrEqual(4);
      expect(result.dataset.fileId).toBe('test-file-id');
      expect(result.dataset.rootNodeId).toBe('80:800');
      expect(result.dataset.hierarchyRootNodeId).toBe('80:800');
      expect(result.dataset.extractedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      const rootFrame = result.dataset.entries.find((entry) => entry.nodeId === '80:800');
      expect(rootFrame).toMatchObject({
        x: 0,
        y: 0,
        width: 375,
        height: 812,
        autoLayout: {
          layoutMode: 'VERTICAL',
          primaryAxisAlignItems: 'MIN',
          counterAxisAlignItems: 'CENTER',
          paddingTop: 24,
          paddingRight: 16,
          paddingBottom: 24,
          paddingLeft: 16,
          itemSpacing: 12,
          counterAxisSpacing: 8,
        },
      });

      const headerRow = result.dataset.entries.find((entry) => entry.nodeId === '80:810');
      expect(headerRow?.autoLayout).toMatchObject({
        layoutMode: 'HORIZONTAL',
        primaryAxisAlignItems: 'SPACE_BETWEEN',
        counterAxisAlignItems: 'CENTER',
        itemSpacing: 8,
      });
      expect(headerRow?.layoutSizingHorizontal).toBe('FILL');
      expect(headerRow?.layoutSizingVertical).toBe('HUG');

      const title = result.dataset.entries.find((entry) => entry.nodeId === '80:811');
      expect(title).toMatchObject({
        layoutGrow: 1,
        layoutAlign: 'STRETCH',
      });
    });
  });

  describe('constrained nodes — US-013 AC2', () => {
    const document = loadFixture('constrained-nodes.json');
    const hierarchy = buildHierarchy(document, '90:900');

    it('captures LayoutConstraints on applicable entries', () => {
      const result = extractLayout(buildLayoutInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const pinnedLeft = result.dataset.entries.find((entry) => entry.nodeId === '90:910');
      expect(pinnedLeft?.constraints).toEqual({ horizontal: 'LEFT', vertical: 'TOP' });

      const stretchHorizontal = result.dataset.entries.find((entry) => entry.nodeId === '90:920');
      expect(stretchHorizontal?.constraints).toEqual({ horizontal: 'LEFT_RIGHT', vertical: 'TOP' });

      const bottomAnchored = result.dataset.entries.find((entry) => entry.nodeId === '90:930');
      expect(bottomAnchored?.constraints).toEqual({ horizontal: 'CENTER', vertical: 'BOTTOM' });

      const scaleBoth = result.dataset.entries.find((entry) => entry.nodeId === '90:940');
      expect(scaleBoth?.constraints).toEqual({ horizontal: 'SCALE', vertical: 'SCALE' });
    });
  });

  describe('no layout metadata — empty dataset success', () => {
    const document = loadFixture('no-layout-metadata.json');
    const hierarchy = buildHierarchy(document, '100:1000');

    it('returns success with empty entries when no resolvable bounding boxes', () => {
      const result = extractLayout(buildLayoutInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries).toEqual([]);
      expect(result.dataset.rootNodeId).toBe('100:1000');
    });
  });

  describe('error paths', () => {
    it('returns EXTRACTION_ROOT_NOT_FOUND for null rootDocument', () => {
      const document = loadFixture('auto-layout-frame.json');
      const hierarchy = buildHierarchy(document, '80:800');
      const result = extractLayout(buildLayoutInput(null, hierarchy, '80:800'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.nodeId).toBe('80:800');
    });

    it('fails when hierarchy rootNodeId does not match extraction rootNodeId', () => {
      const document = loadFixture('auto-layout-frame.json');
      const hierarchy = buildHierarchy(document, '80:800');
      const result = extractLayout(buildLayoutInput(document, hierarchy, '80:999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.message).toContain('does not match');
    });

    it('skips nodes with missing or malformed bounding boxes without failing extraction', () => {
      const document = loadFixture('missing-bounding-box.json');
      const hierarchy = buildHierarchy(document, '110:1100');
      const result = extractLayout(buildLayoutInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const nodeIds = result.dataset.entries.map((entry) => entry.nodeId);
      expect(nodeIds).toContain('110:1100');
      expect(nodeIds).toContain('110:1110');
      expect(nodeIds).not.toContain('110:1120');
      expect(nodeIds).not.toContain('110:1130');
      expect(nodeIds).not.toContain('110:1140');
    });
  });

  describe('cross-story — hierarchy then layout', () => {
    it('runs extractHierarchy then extractLayout on the same fixture', () => {
      const document = loadFixture('auto-layout-frame.json');

      const hierarchyResult = extractHierarchy({
        fileId: 'test-file-id',
        targetNodeId: '80:800',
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

      expect(layoutResult.dataset.hierarchyRootNodeId).toBe(
        hierarchyResult.hierarchy.rootNodeId,
      );
      expect(layoutResult.dataset.entries.length).toBeGreaterThan(0);

      for (const entry of layoutResult.dataset.entries) {
        expect(entry.nodeId).toBeTruthy();
      }
    });
  });
});
