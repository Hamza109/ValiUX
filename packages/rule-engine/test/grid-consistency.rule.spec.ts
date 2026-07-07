import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { loadLayoutConfig } from '../src/config/load-layout-config';
import { evaluateGridConsistency } from '../src/validators/layout/grid-consistency.rule';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('evaluateGridConsistency', () => {
  const config = loadLayoutConfig();
  if ('success' in config) throw new Error('config failed');

  it('flags off-grid positions', () => {
    const findings = evaluateGridConsistency(loadFixture('off-grid-positions.json').entries, config);
    expect(findings.some((f) => f.ruleId === 'layout.grid.off_grid_position')).toBe(true);
  });
});
