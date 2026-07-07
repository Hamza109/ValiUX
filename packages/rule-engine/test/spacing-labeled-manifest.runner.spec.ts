import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { runSpacingRules } from '../src/validators/spacing/spacing.validator';

interface ManifestExpectation {
  ruleId: string;
  category: string;
  nodeIds: string[];
}

interface LabeledManifest {
  fixture: string;
  expectedFindings: ManifestExpectation[];
}

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('spacing labeled manifest runner', () => {
  const manifestDir = join(__dirname, 'fixtures', 'labeled');
  const manifests = readdirSync(manifestDir)
    .filter((file) => file.startsWith('spacing-') && file.endsWith('.manifest.json'))
    .map((file) => ({
      file,
      manifest: JSON.parse(readFileSync(join(manifestDir, file), 'utf-8')) as LabeledManifest,
    }));

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runSpacingRules({ layout: loadFixture(manifest.fixture) });
    expect(result.success).toBe(true);
    if (!result.success) return;

    for (const expected of manifest.expectedFindings) {
      const matching = result.findings.filter((f) => f.ruleId === expected.ruleId);
      expect(matching.length).toBeGreaterThan(0);
      expect(matching.every((f) => f.category === 'Spacing')).toBe(true);
      for (const nodeId of expected.nodeIds) {
        expect(matching.some((f) => f.componentRef.nodeId === nodeId)).toBe(true);
      }
    }

    if (manifest.expectedFindings.length === 0) {
      expect(result.findings).toHaveLength(0);
    }

    expect(result.findings.every((f) => f.category !== 'Layout')).toBe(true);
  });
});
