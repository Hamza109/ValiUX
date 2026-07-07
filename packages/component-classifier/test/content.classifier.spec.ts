import {
  CLASSIFICATION_HIERARCHY_MISSING,
  CLASSIFICATION_ROOT_MISMATCH,
  CLASSIFICATION_VARIABLES_MISSING,
} from '../src/types/classification-error.codes';
import { classifyContentComponents } from '../src/content.classifier';
import { toContentClassificationInput } from '../src/adapters/extraction.adapter';
import { buildHierarchy } from './helpers/build-classification-input';
import { loadContentFixture } from './helpers/load-fixture';

describe('classifyContentComponents', () => {
  describe('validation', () => {
    it('returns CLASSIFICATION_HIERARCHY_MISSING when hierarchy is empty', () => {
      const input = loadContentFixture('list-instances.json');
      const result = classifyContentComponents({
        ...input,
        hierarchy: buildHierarchy('300:1000', []),
      });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.error.code).toBe(CLASSIFICATION_HIERARCHY_MISSING);
    });

    it('returns CLASSIFICATION_ROOT_MISMATCH on provenance mismatch', () => {
      const input = loadContentFixture('list-instances.json');
      const result = classifyContentComponents({ ...input, rootNodeId: '9:9' });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.error.code).toBe(CLASSIFICATION_ROOT_MISMATCH);
    });

    it('returns CLASSIFICATION_VARIABLES_MISSING when variables absent', () => {
      const input = loadContentFixture('list-instances.json');
      const result = classifyContentComponents({
        ...input,
        variablesComponents: null as never,
      });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.error.code).toBe(CLASSIFICATION_VARIABLES_MISSING);
    });
  });

  describe('content classification', () => {
    it('classifies list instances', () => {
      const result = classifyContentComponents(loadContentFixture('list-instances.json'));
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('list');
    });

    it('classifies table instances', () => {
      const result = classifyContentComponents(loadContentFixture('table-instances.json'));
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('table');
    });

    it('classifies badge and chip instances', () => {
      const badge = classifyContentComponents(loadContentFixture('badge-instances.json'));
      const chip = classifyContentComponents(loadContentFixture('chip-instances.json'));
      expect(badge.success && chip.success).toBe(true);
      if (!badge.success || !chip.success) return;
      expect(badge.dataset.classifiedComponents[0].componentType).toBe('badge');
      expect(chip.dataset.classifiedComponents[0].componentType).toBe('chip');
    });

    it('classifies alert and avatar instances', () => {
      const alert = classifyContentComponents(loadContentFixture('alert-banner-instances.json'));
      const avatar = classifyContentComponents(loadContentFixture('avatar-instances.json'));
      expect(alert.success && avatar.success).toBe(true);
      if (!alert.success || !avatar.success) return;
      expect(alert.dataset.classifiedComponents[0].componentType).toBe('alert');
      expect(avatar.dataset.classifiedComponents[0].componentType).toBe('avatar');
    });

    it('classifies image and icon via media join', () => {
      const image = classifyContentComponents(loadContentFixture('image-media-entries.json'));
      const icon = classifyContentComponents(loadContentFixture('icon-media-entries.json'));
      expect(image.success && icon.success).toBe(true);
      if (!image.success || !icon.success) return;
      expect(image.dataset.classifiedComponents[0]).toMatchObject({
        componentType: 'image',
        classificationMethod: 'media_join',
      });
      expect(icon.dataset.classifiedComponents[0]).toMatchObject({
        componentType: 'icon',
        classificationMethod: 'media_join',
      });
    });

    it('prefers avatar instance over image media join', () => {
      const result = classifyContentComponents(
        loadContentFixture('avatar-vs-image-conflict.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0]).toMatchObject({
        nodeId: '308:1100',
        componentType: 'avatar',
        classificationMethod: 'instance_match',
      });
    });

    it('returns empty arrays when no content patterns match', () => {
      const result = classifyContentComponents(loadContentFixture('no-content-patterns.json'));
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents).toEqual([]);
    });
  });

  describe('adapter', () => {
    it('maps extractDesign success shape via toContentClassificationInput', () => {
      const input = loadContentFixture('image-media-entries.json');
      const extraction = {
        success: true as const,
        hierarchy: input.hierarchy,
        typography: {
          fileId: input.fileId,
          rootNodeId: input.rootNodeId,
          hierarchyRootNodeId: input.hierarchyRootNodeId,
          entries: [],
          extractedAt: '2026-07-06T00:00:00.000Z',
        },
        colors: {
          fileId: input.fileId,
          rootNodeId: input.rootNodeId,
          hierarchyRootNodeId: input.hierarchyRootNodeId,
          entries: [],
          contrastPairs: [],
          extractedAt: '2026-07-06T00:00:00.000Z',
        },
        layout: {
          fileId: input.fileId,
          rootNodeId: input.rootNodeId,
          hierarchyRootNodeId: input.hierarchyRootNodeId,
          entries: [],
          extractedAt: '2026-07-06T00:00:00.000Z',
        },
        media: input.media,
        variablesComponents: input.variablesComponents,
      };

      const adapted = toContentClassificationInput(extraction);
      expect(adapted.media).toBe(input.media);
      expect(adapted.hierarchy).toBe(input.hierarchy);
    });
  });
});
