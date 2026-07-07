import * as fs from 'fs';
import * as path from 'path';

import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import { extractTypography } from '../src/extractors/typography.extractor';
import {
  EXTRACTION_MALFORMED_NODE,
  EXTRACTION_ROOT_NOT_FOUND,
} from '../src/errors/extraction-error.codes';
import type { DesignHierarchy } from '../src/types/hierarchy.types';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';
import type { TypographyExtractionInput } from '../src/types/typography-extraction.types';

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

function buildTypographyInput(
  document: FigmaNodeDocument | null,
  hierarchy: DesignHierarchy,
  rootNodeId = hierarchy.rootNodeId,
): TypographyExtractionInput {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    rootDocument: document,
    hierarchy,
  };
}

describe('extractTypography', () => {
  describe('multi-text fixture — US-011 AC1', () => {
    const document = loadFixture('multi-text-styles.json');
    const hierarchy = buildHierarchy(document, '10:100');

    it('captures typography for all TEXT nodes with required fields', () => {
      const result = extractTypography(buildTypographyInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries).toHaveLength(4);
      expect(result.dataset.fileId).toBe('test-file-id');
      expect(result.dataset.rootNodeId).toBe('10:100');
      expect(result.dataset.hierarchyRootNodeId).toBe('10:100');
      expect(result.dataset.extractedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      const heading = result.dataset.entries.find((entry) => entry.nodeId === '10:110');
      expect(heading).toMatchObject({
        name: 'Heading',
        parentNodeId: '10:100',
        fontFamily: 'Inter',
        fontSize: 32,
        fontWeight: 700,
        lineHeight: { value: 40, unit: 'PIXELS' },
        letterSpacing: -0.5,
        textAlignHorizontal: 'LEFT',
        textAlignVertical: 'TOP',
        textDecoration: 'NONE',
        textCase: 'ORIGINAL',
        characters: 'Welcome Back',
      });

      const subheading = result.dataset.entries.find((entry) => entry.nodeId === '10:120');
      expect(subheading).toMatchObject({
        fontFamily: 'Roboto',
        fontSize: 18,
        fontWeight: 500,
        lineHeight: { value: 150, unit: 'PERCENT' },
        textAlignHorizontal: 'CENTER',
        textDecoration: 'UNDERLINE',
        textCase: 'UPPER',
      });

      const body = result.dataset.entries.find((entry) => entry.nodeId === '10:131');
      expect(body?.parentNodeId).toBe('10:130');
      expect(body?.fontFamily).toBe('Inter');
      expect(body?.fontSize).toBe(14);
    });
  });

  describe('empty dataset — US-011 AC2', () => {
    it('succeeds with empty entries when no TEXT nodes exist', () => {
      const document = loadFixture('no-text-nodes.json');
      const hierarchy = buildHierarchy(document, '20:200');
      const result = extractTypography(buildTypographyInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.entries).toEqual([]);
      expect(result.dataset.rootNodeId).toBe('20:200');
    });
  });

  describe('error paths', () => {
    it('returns EXTRACTION_ROOT_NOT_FOUND when root document is null', () => {
      const hierarchy = buildHierarchy(loadFixture('no-text-nodes.json'), '20:200');
      const result = extractTypography(buildTypographyInput(null, hierarchy, '20:200'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.nodeId).toBe('20:200');
    });

    it('returns EXTRACTION_MALFORMED_NODE for TEXT node missing fontFamily and fontSize', () => {
      const document = loadFixture('text-missing-style.json');
      const hierarchy = buildHierarchy(document, '30:300');
      const result = extractTypography(buildTypographyInput(document, hierarchy));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_MALFORMED_NODE);
      expect(result.error.nodeId).toBe('30:320');
    });

    it('fails when hierarchy rootNodeId does not match extraction rootNodeId', () => {
      const document = loadFixture('no-text-nodes.json');
      const hierarchy = buildHierarchy(document, '20:200');
      const result = extractTypography(buildTypographyInput(document, hierarchy, '20:999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.message).toContain('does not match');
    });
  });

  describe('cross-story — hierarchy then typography', () => {
    it('runs extractHierarchy then extractTypography on the same fixture', () => {
      const document = loadFixture('multi-text-styles.json');

      const hierarchyResult = extractHierarchy({
        fileId: 'test-file-id',
        targetNodeId: '10:100',
        rootDocument: document,
      });

      expect(hierarchyResult.success).toBe(true);
      if (!hierarchyResult.success) {
        return;
      }

      const typographyResult = extractTypography({
        fileId: 'test-file-id',
        rootNodeId: hierarchyResult.hierarchy.rootNodeId,
        rootDocument: document,
        hierarchy: hierarchyResult.hierarchy,
      });

      expect(typographyResult.success).toBe(true);
      if (!typographyResult.success) {
        return;
      }

      expect(typographyResult.dataset.hierarchyRootNodeId).toBe(
        hierarchyResult.hierarchy.rootNodeId,
      );
      expect(typographyResult.dataset.entries.length).toBeGreaterThan(0);

      for (const entry of typographyResult.dataset.entries) {
        expect(entry.parentNodeId).toBeTruthy();
      }
    });
  });
});
