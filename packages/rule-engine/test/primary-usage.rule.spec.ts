import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset } from '@ux-validator/design-extractor';
import { loadColorConfig } from '../src/config/load-color-config';
import { evaluatePrimaryUsage } from '../src/validators/color/primary-usage.rule';

function loadFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

describe('evaluatePrimaryUsage', () => {
  const config = loadColorConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags primary overuse when all entries use primary palette', () => {
    const dataset = loadFixture('mixed-primary-blues.json');
    const findings = evaluatePrimaryUsage(dataset.entries, config);

    expect(findings.some((f) => f.ruleId === 'color.primary.overuse')).toBe(true);
  });
});
