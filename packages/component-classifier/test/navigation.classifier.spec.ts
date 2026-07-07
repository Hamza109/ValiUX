import {
  CLASSIFICATION_HIERARCHY_MISSING,
  CLASSIFICATION_ROOT_MISMATCH,
  CLASSIFICATION_VARIABLES_MISSING,
} from '../src/types/classification-error.codes';
import { classifyNavigationComponents } from '../src/navigation.classifier';
import { toNavigationClassificationInput } from '../src/adapters/extraction.adapter';
import { buildHierarchy } from './helpers/build-classification-input';
import { loadNavigationFixture } from './helpers/load-fixture';

describe('classifyNavigationComponents', () => {
  describe('validation', () => {
    it('returns CLASSIFICATION_HIERARCHY_MISSING when hierarchy is empty', () => {
      const input = loadNavigationFixture('nav-bar-instances.json');
      const result = classifyNavigationComponents({
        ...input,
        hierarchy: buildHierarchy('200:1000', []),
      });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.error.code).toBe(CLASSIFICATION_HIERARCHY_MISSING);
    });

    it('returns CLASSIFICATION_ROOT_MISMATCH on provenance mismatch', () => {
      const input = loadNavigationFixture('nav-bar-instances.json');
      const result = classifyNavigationComponents({
        ...input,
        rootNodeId: '9:9',
      });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.error.code).toBe(CLASSIFICATION_ROOT_MISMATCH);
    });

    it('returns CLASSIFICATION_VARIABLES_MISSING when variables absent', () => {
      const input = loadNavigationFixture('nav-bar-instances.json');
      const result = classifyNavigationComponents({
        ...input,
        variablesComponents: null as never,
      });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.error.code).toBe(CLASSIFICATION_VARIABLES_MISSING);
    });

    it('never throws on validation failures', () => {
      const input = loadNavigationFixture('nav-bar-instances.json');
      expect(() =>
        classifyNavigationComponents({
          ...input,
          hierarchy: buildHierarchy('200:1000', []),
        }),
      ).not.toThrow();
    });
  });

  describe('nav bar and menu classification', () => {
    it('classifies navbar instances', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('nav-bar-instances.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;

      expect(result.dataset.classifiedComponents[0]).toMatchObject({
        nodeId: '200:1100',
        componentType: 'nav_bar',
        classificationMethod: 'instance_match',
      });
    });

    it('classifies heuristic-named navbar frames', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('heuristic-named-navbar.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;

      expect(result.dataset.classifiedComponents[0].componentType).toBe('nav_bar');
    });

    it('classifies dropdown menu instances', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('menu-dropdown-instances.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;

      expect(result.dataset.classifiedComponents[0].componentType).toBe('menu');
    });

    it('classifies inline menu link groups', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('inline-menu-links.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;

      expect(result.dataset.classifiedComponents[0].componentType).toBe('menu');
    });
  });

  describe('container classification', () => {
    it('classifies card instances', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('card-instances.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('card');
    });

    it('classifies dialog instances', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('dialog-instances.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('dialog');
    });

    it('classifies modal instances', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('modal-overlay-instances.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('modal');
    });

    it('classifies tab group instances', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('tab-group-instances.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('tab');
    });
  });

  describe('conflict resolution', () => {
    it('resolves tab vs navbar via instance match', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('tab-vs-navbar-conflict.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('nav_bar');
    });

    it('resolves dialog vs modal via instance match', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('dialog-vs-modal-conflict.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents[0].componentType).toBe('modal');
    });
  });

  describe('empty success', () => {
    it('returns empty arrays when no navigation patterns match', () => {
      const result = classifyNavigationComponents(
        loadNavigationFixture('no-navigation-patterns.json'),
      );
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.dataset.classifiedComponents).toEqual([]);
    });
  });

  describe('adapter', () => {
    it('maps extractDesign success shape via toNavigationClassificationInput', () => {
      const input = loadNavigationFixture('nav-bar-instances.json');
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
        layout: input.layout ?? {
          fileId: input.fileId,
          rootNodeId: input.rootNodeId,
          hierarchyRootNodeId: input.hierarchyRootNodeId,
          entries: [],
          extractedAt: '2026-07-06T00:00:00.000Z',
        },
        media: {
          fileId: input.fileId,
          rootNodeId: input.rootNodeId,
          hierarchyRootNodeId: input.hierarchyRootNodeId,
          entries: [],
          extractedAt: '2026-07-06T00:00:00.000Z',
        },
        variablesComponents: input.variablesComponents,
      };

      const adapted = toNavigationClassificationInput(extraction);
      expect(adapted.hierarchy).toBe(input.hierarchy);
      expect(adapted.rootNodeId).toBe(input.rootNodeId);
    });
  });
});
