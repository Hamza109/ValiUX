import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset } from '@ux-validator/design-extractor';
import { loadColorConfig } from '../src/config/load-color-config';
import { evaluateSecondaryUsage } from '../src/validators/color/secondary-usage.rule';

function loadFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

describe('evaluateSecondaryUsage', () => {
  const config = loadColorConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags secondary color on background', () => {
    const dataset = loadFixture('off-palette-accent.json');
    const findings = evaluateSecondaryUsage(dataset.entries, config);

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('color.secondary.misapplied');
    expect(findings[0].category).toBe('Colors');
  });
});
