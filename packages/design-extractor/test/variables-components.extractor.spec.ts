import * as fs from 'fs';
import * as path from 'path';

import { extractVariablesAndComponents } from '../src/extractors/variables-components.extractor';
import { extractHierarchy } from '../src/extractors/hierarchy.extractor';
import { extractDesign } from '../src/extractors/design.extractor';
import { EXTRACTION_ROOT_NOT_FOUND } from '../src/errors/extraction-error.codes';
import type { DesignHierarchy } from '../src/types/hierarchy.types';
import type { FigmaNodeDocument } from '../src/types/figma-node.types';
import type { VariablesComponentsExtractionInput } from '../src/types/variables-components-extraction.types';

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

function buildInput(
  document: FigmaNodeDocument | null,
  hierarchy: DesignHierarchy,
  rootNodeId = hierarchy.rootNodeId,
): VariablesComponentsExtractionInput {
  return {
    fileId: 'test-file-id',
    rootNodeId,
    rootDocument: document,
    hierarchy,
  };
}

describe('extractVariablesAndComponents', () => {
  describe('variable bindings — US-015 AC1', () => {
    const document = loadFixture('bound-variables-nodes.json');
    const hierarchy = buildHierarchy(document, '200:2000');

    it('captures boundVariables bindings with property paths and resolved values', () => {
      const result = extractVariablesAndComponents(buildInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.bindings.length).toBeGreaterThanOrEqual(3);
      expect(result.dataset.fileId).toBe('test-file-id');
      expect(result.dataset.rootNodeId).toBe('200:2000');
      expect(result.dataset.hierarchyRootNodeId).toBe('200:2000');
      expect(result.dataset.extractedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);

      const fillBinding = result.dataset.bindings.find(
        (entry) => entry.propertyPath === 'fills[0]',
      );
      expect(fillBinding).toMatchObject({
        nodeId: '200:2010',
        variableId: 'VariableID:200:1',
        collectionId: 'VariableCollectionId:200:10',
        resolvedValue: { r: 0.2, g: 0.4, b: 0.9, a: 1 },
      });

      const strokeBinding = result.dataset.bindings.find(
        (entry) => entry.propertyPath === 'strokes[0]',
      );
      expect(strokeBinding).toMatchObject({
        nodeId: '200:2010',
        variableId: 'VariableID:200:2',
      });

      const textBinding = result.dataset.bindings.find(
        (entry) => entry.propertyPath === 'characters',
      );
      expect(textBinding).toMatchObject({
        nodeId: '200:2020',
        variableId: 'VariableID:200:3',
      });
    });
  });

  describe('component instances — US-015 AC2', () => {
    const document = loadFixture('component-instance-overrides.json');
    const hierarchy = buildHierarchy(document, '210:2100');

    it('captures INSTANCE entries with overrides and skips missing componentId', () => {
      const result = extractVariablesAndComponents(buildInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.instances).toHaveLength(1);

      const cardInstance = result.dataset.instances[0];
      expect(cardInstance).toMatchObject({
        instanceNodeId: '210:2110',
        name: 'Card / Default',
        componentId: '210:3000',
        parentNodeId: '210:2100',
      });
      expect(cardInstance.overrides).toHaveLength(3);
      expect(cardInstance.overrides).toEqual(
        expect.arrayContaining([
          { propertyName: 'Title#210:1', type: 'TEXT', value: 'Welcome back' },
          { propertyName: 'ShowIcon#210:2', type: 'BOOLEAN', value: true },
          { propertyName: 'Avatar#210:3', type: 'INSTANCE_SWAP', value: '210:3050' },
        ]),
      );
    });
  });

  describe('component definitions — US-015 AC3', () => {
    const document = loadFixture('component-master-and-instance.json');
    const hierarchy = buildHierarchy(document, '220:2200');

    it('captures COMPONENT, COMPONENT_SET, and variant definitions', () => {
      const result = extractVariablesAndComponents(buildInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.definitions.length).toBeGreaterThanOrEqual(4);
      expect(result.dataset.instances).toHaveLength(1);

      const master = result.dataset.definitions.find(
        (entry) => entry.componentNodeId === '220:2300',
      );
      expect(master).toMatchObject({
        name: 'Button',
        nodeType: 'COMPONENT',
        key: 'a1b2c3d4e5f6',
        description: 'Primary action button',
      });

      const variantSet = result.dataset.definitions.find(
        (entry) => entry.componentNodeId === '220:2400',
      );
      expect(variantSet).toMatchObject({
        name: 'Button Set',
        nodeType: 'COMPONENT_SET',
        key: 'setkey789abc',
      });

      const defaultVariant = result.dataset.definitions.find(
        (entry) => entry.componentNodeId === '220:2401',
      );
      expect(defaultVariant).toMatchObject({
        name: 'State=Default',
        nodeType: 'COMPONENT',
        variantSetNodeId: '220:2400',
      });

      const instance = result.dataset.instances[0];
      expect(instance).toMatchObject({
        instanceNodeId: '220:2500',
        componentId: '220:2300',
      });
    });
  });

  describe('empty dataset — SC-004', () => {
    const document = loadFixture('no-variables-or-components.json');
    const hierarchy = buildHierarchy(document, '230:2300');

    it('returns success with empty bindings, instances, and definitions', () => {
      const result = extractVariablesAndComponents(buildInput(document, hierarchy));

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.dataset.bindings).toEqual([]);
      expect(result.dataset.instances).toEqual([]);
      expect(result.dataset.definitions).toEqual([]);
    });
  });

  describe('error paths', () => {
    it('returns EXTRACTION_ROOT_NOT_FOUND for null rootDocument', () => {
      const document = loadFixture('bound-variables-nodes.json');
      const hierarchy = buildHierarchy(document, '200:2000');
      const result = extractVariablesAndComponents(buildInput(null, hierarchy, '200:2000'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.nodeId).toBe('200:2000');
    });

    it('fails when hierarchy rootNodeId does not match extraction rootNodeId', () => {
      const document = loadFixture('bound-variables-nodes.json');
      const hierarchy = buildHierarchy(document, '200:2000');
      const result = extractVariablesAndComponents(buildInput(document, hierarchy, '200:9999'));

      expect(result.success).toBe(false);
      if (result.success) {
        return;
      }

      expect(result.error.code).toBe(EXTRACTION_ROOT_NOT_FOUND);
      expect(result.error.message).toContain('does not match');
    });
  });

  describe('full pipeline — extractDesign returns six datasets', () => {
    it('includes variablesComponents in extractDesign composer output', () => {
      const document = loadFixture('component-master-and-instance.json');
      const result = extractDesign({
        fileId: 'test-file-id',
        targetNodeId: '220:2200',
        rootDocument: document,
      });

      expect(result.success).toBe(true);
      if (!result.success) {
        return;
      }

      expect(result.hierarchy).toBeDefined();
      expect(result.typography).toBeDefined();
      expect(result.colors).toBeDefined();
      expect(result.layout).toBeDefined();
      expect(result.media).toBeDefined();
      expect(result.variablesComponents).toBeDefined();

      expect(result.variablesComponents.rootNodeId).toBe(result.hierarchy.rootNodeId);
      expect(result.variablesComponents.hierarchyRootNodeId).toBe(result.hierarchy.rootNodeId);
      expect(result.variablesComponents.instances.length).toBeGreaterThan(0);
      expect(result.variablesComponents.definitions.length).toBeGreaterThan(0);
    });
  });
});
