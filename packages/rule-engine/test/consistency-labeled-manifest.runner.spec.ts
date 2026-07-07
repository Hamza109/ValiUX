import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type {
  ColorDataset,
  LayoutDataset,
  TypographyDataset,
  VariablesComponentsDataset,
} from '@ux-validator/design-extractor';
import { runConsistencyRules } from '../src/validators/consistency/consistency.validator';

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

describe('consistency labeled manifest runner', () => {
  const manifests = readdirSync(join(__dirname, 'fixtures', 'labeled'))
    .filter(
      (file) =>
        file.startsWith('consistency-') &&
        file.endsWith('.manifest.json') &&
        file !== 'consistency-violation.manifest.json',
    )
    .map((file) => ({
      file,
      manifest: JSON.parse(
        readFileSync(join(__dirname, 'fixtures', 'labeled', file), 'utf-8'),
      ) as LabeledManifest,
    }));

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runConsistencyRules({
      classification: manifest.fixtures.classification
        ? loadFixture<ComponentClassificationDataset>(manifest.fixtures.classification)
        : undefined,
      variablesComponents: manifest.fixtures.variablesComponents
        ? loadFixture<VariablesComponentsDataset>(manifest.fixtures.variablesComponents)
        : undefined,
      layout: manifest.fixtures.layout
        ? loadFixture<LayoutDataset>(manifest.fixtures.layout)
        : undefined,
      typography: manifest.fixtures.typography
        ? loadFixture<TypographyDataset>(manifest.fixtures.typography)
        : undefined,
      colors: manifest.fixtures.colors
        ? loadFixture<ColorDataset>(manifest.fixtures.colors)
        : undefined,
    });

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
