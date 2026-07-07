import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignHierarchy, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { runVisualHierarchyRules } from '../src/validators/visual-hierarchy/visual-hierarchy.validator';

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

describe('visual hierarchy labeled manifest runner', () => {
  const manifests = readdirSync(join(__dirname, 'fixtures', 'labeled'))
    .filter((file) => file.startsWith('visual-hierarchy-') && file.endsWith('.manifest.json'))
    .map((file) => ({
      file,
      manifest: JSON.parse(
        readFileSync(join(__dirname, 'fixtures', 'labeled', file), 'utf-8'),
      ) as LabeledManifest,
    }));

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runVisualHierarchyRules({
      classification: manifest.fixtures.classification
        ? loadFixture<ComponentClassificationDataset>(manifest.fixtures.classification)
        : undefined,
      hierarchy: manifest.fixtures.hierarchy
        ? loadFixture<DesignHierarchy>(manifest.fixtures.hierarchy)
        : undefined,
      layout: manifest.fixtures.layout
        ? loadFixture<LayoutDataset>(manifest.fixtures.layout)
        : undefined,
      typography: manifest.fixtures.typography
        ? loadFixture<TypographyDataset>(manifest.fixtures.typography)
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
