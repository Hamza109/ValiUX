import * as fs from 'fs';
import * as path from 'path';

import { extractColors } from '../src/extractors/color.extractor';
import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../src/errors/extraction-error.codes';
import type { DesignHierarchy } from '../src/types/hierarchy.types';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';
import type { ColorExtractionInput } from '../src/types/color-extraction.types';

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

function buildColorInput(
  document: FigmaNodeDocument | null,
  hierarchy: DesignHierarchy,
  rootNodeId = hierarchy.rootNodeId,
): ColorExtractionInput {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    rootDocument: document,
    hierarchy,
  };
}

describe('extractColors', () => {
  describe('multi-color fixture — US-012 AC1', () => {
    const document = loadFixture('multi-color-elements.json');
    const hierarchy = buildHierarchy(document, '40:400');

    it('captures fill, stroke, text, and background entries', () => {
      const result = extractColors(buildColorInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries.length).toBeGreaterThanOrEqual(4);
      expect(result.dataset.fileId).toBe('test-file-id');
      expect(result.dataset.rootNodeId).toBe('40:400');
      expect(result.dataset.hierarchyRootNodeId).toBe('40:400');
      expect(result.dataset.extractedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      const background = result.dataset.entries.find((entry) => entry.usage === 'background');
      expect(background).toMatchObject({
        nodeId: '40:400',
        paintType: 'SOLID',
        color: { hex: '#F2F2F7' },
      });

      const fill = result.dataset.entries.find(
        (entry) => entry.nodeId === '40:410' && entry.usage === 'fill',
      );
      expect(fill).toMatchObject({
        paintType: 'SOLID',
        color: { hex: '#3366CC' },
      });

      const stroke = result.dataset.entries.find((entry) => entry.usage === 'stroke');
      expect(stroke).toMatchObject({
        nodeId: '40:410',
        paintType: 'SOLID',
        color: { hex: '#1A1A1A' },
      });

      const text = result.dataset.entries.find((entry) => entry.usage === 'text');
      expect(text).toMatchObject({
        nodeId: '40:420',
        paintType: 'SOLID',
        color: { hex: '#000000' },
      });
    });
  });

  describe('contrast pairs — US-012 AC2', () => {
    it('produces foreground/background pair for text-on-background fixture', () => {
      const document = loadFixture('text-on-background.json');
      const hierarchy = buildHierarchy(document, '50:500');
      const result = extractColors(buildColorInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.contrastPairs.length).toBeGreaterThanOrEqual(1);

      const pair = result.dataset.contrastPairs[0];
      expect(pair).toMatchObject({
        textNodeId: '50:510',
        foregroundNodeId: '50:510',
        backgroundNodeId: '50:500',
        pairType: 'text-on-background',
        foregroundColor: { hex: '#1A1A1A' },
        backgroundColor: { hex: '#FFFFFF' },
      });
    });
  });

  describe('empty dataset — US-012 AC3', () => {
    it('succeeds with empty entries and contrastPairs when no solid colors exist', () => {
      const document = loadFixture('no-solid-colors.json');
      const hierarchy = buildHierarchy(document, '60:600');
      const result = extractColors(buildColorInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const solidEntries = result.dataset.entries.filter((entry) => entry.paintType === 'SOLID');
      expect(solidEntries).toEqual([]);
      expect(result.dataset.contrastPairs).toEqual([]);
    });
  });

  describe('error paths', () => {
    it('returns EXTRACTION_ROOT_NOT_FOUND when root document is null', () => {
      const hierarchy = buildHierarchy(loadFixture('no-solid-colors.json'), '60:600');
      const result = extractColors(buildColorInput(null, hierarchy, '60:600'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.nodeId).toBe('60:600');
    });

    it('returns EXTRACTION_MALFORMED_NODE for SOLID paint missing color object', () => {
      const document = loadFixture('solid-paint-missing-color.json');
      const hierarchy = buildHierarchy(document, '70:700');
      const result = extractColors(buildColorInput(document, hierarchy));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_MALFORMED_NODE);
      expect(result.error.nodeId).toBe('70:710');
    });

    it('fails when hierarchy rootNodeId does not match extraction rootNodeId', () => {
      const document = loadFixture('no-solid-colors.json');
      const hierarchy = buildHierarchy(document, '60:600');
      const result = extractColors(buildColorInput(document, hierarchy, '60:999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.message).toContain('does not match');
    });
  });

  describe('cross-story — hierarchy then colors', () => {
    it('runs extractHierarchy then extractColors on the same fixture', () => {
      const document = loadFixture('multi-color-elements.json');

      const hierarchyResult = extractHierarchy({
        fileId: 'test-file-id',
        targetNodeId: '40:400',
        rootDocument: document,
      });

      expect(hierarchyResult.success).toBe(true);
      if (!hierarchyResult.success) {
        return;
      }

      const colorResult = extractColors({
        fileId: 'test-file-id',
        rootNodeId: hierarchyResult.hierarchy.rootNodeId,
        rootDocument: document,
        hierarchy: hierarchyResult.hierarchy,
      });

      expect(colorResult.success).toBe(true);
      if (!colorResult.success) {
        return;
      }

      expect(colorResult.dataset.hierarchyRootNodeId).toBe(
        hierarchyResult.hierarchy.rootNodeId,
      );
      expect(colorResult.dataset.entries.length).toBeGreaterThan(0);

      for (const entry of colorResult.dataset.entries) {
        expect(entry.nodeId).toBeTruthy();
      }
    });
  });
});
