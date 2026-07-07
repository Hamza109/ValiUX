import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { ColorDataset, LayoutDataset, TypographyDataset } from '@ux-validator/design-extractor';
import { runAccessibilityRules } from '../src/validators/accessibility/accessibility.validator';

interface ManifestExpectation {
  ruleId: string;
  category: string;
  nodeIds: string[];
}

interface SingleFixtureManifest {
  fixture: string;
  expectedFindings: ManifestExpectation[];
}

interface CompositeFixtureManifest {
  fixtures: {
    layout: string;
    classification: string;
  };
  expectedFindings: ManifestExpectation[];
}

function loadColorFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

function loadTypographyFixture(name: string): TypographyDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as TypographyDataset;
}

function loadLayoutFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

function loadClassificationFixture(name: string): ComponentClassificationDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as ComponentClassificationDataset;
}

function runFromManifest(manifest: SingleFixtureManifest | CompositeFixtureManifest) {
  if ('fixtures' in manifest) {
    return runAccessibilityRules({
      layout: loadLayoutFixture(manifest.fixtures.layout),
      classification: loadClassificationFixture(manifest.fixtures.classification),
    });
  }

  if (manifest.fixture.includes('contrast')) {
    return runAccessibilityRules({ colors: loadColorFixture(manifest.fixture) });
  }

  return runAccessibilityRules({ typography: loadTypographyFixture(manifest.fixture) });
}

describe('accessibility labeled manifest runner', () => {
  const manifestDir = join(__dirname, 'fixtures', 'labeled');
  const manifests = readdirSync(manifestDir)
    .filter((file) => file.startsWith('accessibility-') && file.endsWith('.manifest.json'))
    .map((file) => {
      const manifest = JSON.parse(
        readFileSync(join(manifestDir, file), 'utf-8'),
      ) as SingleFixtureManifest | CompositeFixtureManifest;
      return { file, manifest };
    });

  it.each(manifests)('$file matches expected findings', ({ manifest }) => {
    const result = runFromManifest(manifest);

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
  });
});
