import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset } from '@ux-validator/design-extractor';
import { loadColorConfig } from '../src/config/load-color-config';
import { evaluateConsistency } from '../src/validators/color/consistency.rule';

function loadFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

describe('evaluateConsistency', () => {
  const config = loadColorConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags mixed fill colors', () => {
    const dataset = loadFixture('mixed-primary-blues.json');
    const findings = evaluateConsistency(dataset.entries, config);

    expect(findings.some((f) => f.ruleId === 'color.consistency.mixed_values')).toBe(true);
    expect(findings.every((f) => f.category === 'Colors')).toBe(true);
  });

  it('passes clean color dataset', () => {
    const dataset = loadFixture('clean-colors.json');
    const findings = evaluateConsistency(dataset.entries, config);

    expect(findings).toHaveLength(0);
  });
});
