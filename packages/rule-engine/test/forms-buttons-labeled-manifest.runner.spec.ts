import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  DesignHierarchy,
  LayoutDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import { runFormRules } from '../src/validators/forms/forms.validator';
import { runButtonRules } from '../src/validators/buttons/buttons.validator';

interface ManifestExpectation {
  ruleId: string;
  category: string;
  nodeIds: string[];
}

interface LabeledManifest {
  fixtures: Record<string, string>;
  expectedFindings: ManifestExpectation[];
}

function loadFixture<T>(relativePath: string): T {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', relativePath), 'utf-8'),
  ) as T;
}

function runManifest(manifest: LabeledManifest, runner: 'forms' | 'buttons') {
  const classification = manifest.fixtures.classification
    ? loadFixture<ComponentClassificationDataset>(manifest.fixtures.classification)
    : undefined;
  const hierarchy = manifest.fixtures.hierarchy
    ? loadFixture<DesignHierarchy>(manifest.fixtures.hierarchy)
    : undefined;
  const layout = manifest.fixtures.layout
    ? loadFixture<LayoutDataset>(manifest.fixtures.layout)
    : undefined;
  const colors = manifest.fixtures.colors
    ? loadFixture<ColorDataset>(manifest.fixtures.colors)
    : undefined;
  const variablesComponents = manifest.fixtures.variablesComponents
    ? loadFixture<VariablesComponentsDataset>(manifest.fixtures.variablesComponents)
    : undefined;

  if (runner === 'forms') {
    return runFormRules({ classification, hierarchy, variablesComponents });
  }

  return runButtonRules({ classification, layout, colors, variablesComponents });
}

describe('forms labeled manifest runner', () => {
  const manifests = readdirSync(join(__dirname, 'fixtures', 'labeled'))
    .filter((file) => file.startsWith('forms-') && file.endsWith('.manifest.json'))
    .map((file) => ({
      file,
      manifest: JSON.parse(
        readFileSync(join(__dirname, 'fixtures', 'labeled', file), 'utf-8'),
      ) as LabeledManifest,
    }));

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runManifest(manifest, 'forms');
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    for (const expected of manifest.expectedFindings) {
      const matching = result.findings.filter((finding) => finding.ruleId === expected.ruleId);
      expect(matching.length).toBeGreaterThan(0);
      expect(matching.every((finding) => finding.category === expected.category)).toBe(true);
      for (const nodeId of expected.nodeIds) {
        expect(matching.some((finding) => finding.componentRef.nodeId === nodeId)).toBe(true);
      }
    }
  });
});

describe('buttons labeled manifest runner', () => {
  const manifests = readdirSync(join(__dirname, 'fixtures', 'labeled'))
    .filter((file) => file.startsWith('buttons-') && file.endsWith('.manifest.json'))
    .map((file) => ({
      file,
      manifest: JSON.parse(
        readFileSync(join(__dirname, 'fixtures', 'labeled', file), 'utf-8'),
      ) as LabeledManifest,
    }));

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runManifest(manifest, 'buttons');
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    for (const expected of manifest.expectedFindings) {
      const matching = result.findings.filter((finding) => finding.ruleId === expected.ruleId);
      expect(matching.length).toBeGreaterThan(0);
      expect(matching.every((finding) => finding.category === expected.category)).toBe(true);
      for (const nodeId of expected.nodeIds) {
        expect(matching.some((finding) => finding.componentRef.nodeId === nodeId)).toBe(true);
      }
    }
  });
});
