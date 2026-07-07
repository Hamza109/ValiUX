import * as fs from 'fs';
import * as path from 'path';

import type { NavigationComponentType } from '../src/types/classified-component.types';
import { classifyNavigationComponents } from '../src/navigation.classifier';
import { loadNavigationFixture } from './helpers/load-fixture';

interface ManifestEntry {
  file: string;
  nav_bar: string[];
  menu: string[];
  card: string[];
  dialog: string[];
  modal: string[];
  tab: string[];
}

interface Manifest {
  fixtures: ManifestEntry[];
}

const CATEGORY_KEYS: NavigationComponentType[] = [
  'nav_bar',
  'menu',
  'card',
  'dialog',
  'modal',
  'tab',
];

function recall(expected: string[], actual: string[]): number {
  if (expected.length === 0) {
    return 1;
  }
  const actualSet = new Set(actual);
  return expected.filter((nodeId) => actualSet.has(nodeId)).length / expected.length;
}

describe('navigation recall gate', () => {
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, 'fixtures', 'labeled', 'navigation-recall.manifest.json'),
      'utf-8',
    ),
  ) as Manifest;

  const recalls: Record<NavigationComponentType, number[]> = {
    nav_bar: [],
    menu: [],
    card: [],
    dialog: [],
    modal: [],
    tab: [],
  };

  for (const entry of manifest.fixtures) {
    it(`meets recall targets for ${entry.file}`, () => {
      const result = classifyNavigationComponents(loadNavigationFixture(entry.file));
      expect(result.success).toBe(true);
      if (!result.success) return;

      for (const category of CATEGORY_KEYS) {
        const expected = entry[category];
        const actual = result.dataset.classifiedComponents
          .filter((component) => component.componentType === category)
          .map((component) => component.nodeId);
        const categoryRecall = recall(expected, actual);

        if (expected.length > 0) {
          recalls[category].push(categoryRecall);
        }

        expect(categoryRecall).toBeGreaterThanOrEqual(0.8);
      }
    });
  }

  it('meets macro-averaged per-category recall ≥ 80%', () => {
    const averages = CATEGORY_KEYS.map((category) => {
      const values = recalls[category];
      return values.length === 0
        ? 1
        : values.reduce((sum, value) => sum + value, 0) / values.length;
    });

    const macroRecall =
      averages.reduce((sum, value) => sum + value, 0) / averages.length;

    expect(macroRecall).toBeGreaterThanOrEqual(0.8);
  });
});
