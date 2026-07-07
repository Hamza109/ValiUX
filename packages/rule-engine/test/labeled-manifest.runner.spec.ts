import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { runTypographyRules } from '../src/validators/typography/typography.validator';

interface ManifestExpectation {
  ruleId: string;
  category: string;
  nodeIds: string[];
}

interface LabeledManifest {
  fixture: string;
  expectedFindings: ManifestExpectation[];
}

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('labeled manifest runner', () => {
  const manifestDir = join(__dirname, 'fixtures', 'labeled');
  const manifests = readdirSync(manifestDir)
    .filter(
      (file) =>
        file.endsWith('.manifest.json') &&
        !file.startsWith('color-') &&
        !file.startsWith('layout-') &&
        !file.startsWith('spacing-') &&
        !file.startsWith('accessibility-') &&
        !file.startsWith('forms-') &&
        !file.startsWith('buttons-') &&
        !file.startsWith('navigation-') &&
        !file.startsWith('visual-hierarchy-') &&
        !file.startsWith('content-') &&
        !file.startsWith('consistency-') &&
        !file.startsWith('heuristics-'),
    )
    .map((file) => {
      const manifest = JSON.parse(
        readFileSync(join(manifestDir, file), 'utf-8'),
      ) as LabeledManifest;
      return { file, manifest };
    });

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runTypographyRules({ typography: loadFixture(manifest.fixture) });

    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }

    for (const expected of manifest.expectedFindings) {
      const matching = result.findings.filter((f) => f.ruleId === expected.ruleId);
      expect(matching.length).toBeGreaterThan(0);
      expect(matching.every((f) => f.category === expected.category)).toBe(true);

      for (const nodeId of expected.nodeIds) {
        expect(matching.some((f) => f.componentRef.nodeId === nodeId)).toBe(true);
      }
    }

    if (manifest.expectedFindings.length === 0) {
      expect(result.findings).toHaveLength(0);
    }
  });
});
