import {
  CLASSIFICATION_HIERARCHY_MISSING,
  CLASSIFICATION_ROOT_MISMATCH,
  CLASSIFICATION_VARIABLES_MISSING,
} from '../src/types/classification-error.codes';
import { classifyInteractiveComponents } from '../src/interactive.classifier';
import { toInteractiveClassificationInput } from '../src/adapters/extraction.adapter';
import {
  buildClassificationInput,
  buildHierarchy,
  buildVariablesComponents,
} from './helpers/build-classification-input';
import { loadClassificationFixture } from './helpers/load-fixture';

describe('classifyInteractiveComponents', () => {
  describe('validation', () => {
    it('returns CLASSIFICATION_HIERARCHY_MISSING when hierarchy is empty', () => {
      const input = buildClassificationInput(
        buildHierarchy('1:0', []),
        [],
        [],
      );

      const result = classifyInteractiveComponents(input);
      expect(result).toEqual({
        success: false,
        error: {
          code: CLASSIFICATION_HIERARCHY_MISSING,
          message: 'Hierarchy is missing or contains no nodes.',
        },
      });
    });

    it('returns CLASSIFICATION_ROOT_MISMATCH when provenance IDs differ', () => {
      const hierarchy = buildHierarchy('1:0', [
        {
          id: '1:0',
          name: 'Root',
          type: 'FRAME',
          parentId: null,
          childIds: [],
          depth: 0,
        },
      ]);

      const result = classifyInteractiveComponents({
        fileId: 'test-file-id',
        rootNodeId: '9:9',
        hierarchyRootNodeId: hierarchy.rootNodeId,
        hierarchy,
        variablesComponents: buildVariablesComponents('1:0', [], []),
      });

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }
      expect(result.error.code).toBe(CLASSIFICATION_ROOT_MISMATCH);
    });

    it('never throws on validation failures', () => {
      expect(() =>
        classifyInteractiveComponents({
          fileId: 'f',
          rootNodeId: '1:0',
          hierarchyRootNodeId: '1:0',
          hierarchy: buildHierarchy('1:0', []),
          variablesComponents: null as never,
        }),
      ).not.toThrow();
    });

    it('returns CLASSIFICATION_VARIABLES_MISSING when variablesComponents is null', () => {
      const hierarchy = buildHierarchy('1:0', [
        {
          id: '1:0',
          name: 'Root',
          type: 'FRAME',
          parentId: null,
          childIds: [],
          depth: 0,
        },
      ]);

      const result = classifyInteractiveComponents({
        fileId: 'test-file-id',
        rootNodeId: '1:0',
        hierarchyRootNodeId: '1:0',
        hierarchy,
        variablesComponents: null as never,
      });

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }
      expect(result.error.code).toBe(CLASSIFICATION_VARIABLES_MISSING);
    });
  });

  describe('button classification', () => {
    it('classifies button instances end-to-end', () => {
      const input = loadClassificationFixture('button-component-instances.json');
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const button = result.dataset.classifiedComponents.find(
        (component) => component.componentType === 'button',
      );
      expect(button).toMatchObject({
        nodeId: '100:1100',
        classificationMethod: 'instance_match',
        componentId: '100:3000',
      });
    });

    it('classifies heuristic-named buttons', () => {
      const input = loadClassificationFixture('heuristic-named-buttons.json');
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.classifiedComponents).toHaveLength(1);
      expect(result.dataset.classifiedComponents[0].classificationMethod).toBe(
        'heuristic',
      );
    });
  });

  describe('input field and conflict resolution', () => {
    it('classifies input field instances', () => {
      const input = loadClassificationFixture('input-field-instances.json');
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(
        result.dataset.classifiedComponents.filter(
          (component) => component.componentType === 'input_field',
        ),
      ).toHaveLength(2);
    });

    it('skips ambiguous dual heuristic conflict nodes', () => {
      const input = loadClassificationFixture('conflict-button-input-signals.json');
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.classifiedComponents).toHaveLength(0);
    });
  });

  describe('empty success and determinism', () => {
    it('returns empty arrays when no interactive patterns match', () => {
      const input = loadClassificationFixture('no-interactive-patterns.json');
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.classifiedComponents).toEqual([]);
      expect(result.dataset.formGroupings).toEqual([]);
      expect(result.dataset.fileId).toBe('test-file-id');
      expect(result.dataset.classifiedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('produces deterministic output on repeated calls', () => {
      const input = loadClassificationFixture('form-with-submit.json');
      const first = classifyInteractiveComponents(input);
      const second = classifyInteractiveComponents({
        ...input,
        variablesComponents: { ...input.variablesComponents },
      });

      expect(first.success).toBe(true);
      expect(second.success).toBe(true);
      if (!first.success || !second.success) {
        return;
      }

      expect(first.dataset.classifiedComponents).toEqual(
        second.dataset.classifiedComponents,
      );
      expect(first.dataset.formGroupings).toEqual(second.dataset.formGroupings);
    });
  });

  describe('subtree scope', () => {
    it('only classifies nodes present in hierarchy', () => {
      const input = loadClassificationFixture('button-component-instances.json');
      const result = classifyInteractiveComponents(input);

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      const hierarchyIds = new Set(input.hierarchy.nodes.map((node) => node.id));
      for (const component of result.dataset.classifiedComponents) {
        expect(hierarchyIds.has(component.nodeId)).toBe(true);
      }
    });
  });

  describe('adapter', () => {
    it('maps extractDesign success shape via toInteractiveClassificationInput', () => {
      const input = loadClassificationFixture('button-component-instances.json');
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
        media: {
          fileId: input.fileId,
          rootNodeId: input.rootNodeId,
          hierarchyRootNodeId: input.hierarchyRootNodeId,
          entries: [],
          extractedAt: '2026-07-06T00:00:00.000Z',
        },
        variablesComponents: input.variablesComponents,
      };

      const adapted = toInteractiveClassificationInput(extraction);
      expect(adapted.hierarchy).toBe(input.hierarchy);
      expect(adapted.variablesComponents).toBe(input.variablesComponents);
      expect(adapted.rootNodeId).toBe(input.rootNodeId);
    });
  });
});
