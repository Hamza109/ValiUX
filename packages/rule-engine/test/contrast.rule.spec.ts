import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset } from '@ux-validator/design-extractor';
import { loadColorConfig } from '../src/config/load-color-config';
import { evaluateContrast } from '../src/validators/color/contrast.rule';

function loadFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

describe('evaluateContrast', () => {
  const config = loadColorConfig();
  if ('success' in config) {
    throw new Error('Config failed to load');
  }

  it('flags low contrast pairs', () => {
    const dataset = loadFixture('low-contrast-pair.json');
    const findings = evaluateContrast(dataset.contrastPairs, config);

    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('color.contrast.below_wcag_aa');
    expect(findings[0].category).toBe('Colors');
    expect(findings[0].componentRef.nodeId).toBe('30:110');
  });

  it('passes high contrast pairs', () => {
    const dataset = loadFixture('clean-colors.json');
    const findings = evaluateContrast(dataset.contrastPairs, config);

    expect(findings).toHaveLength(0);
  });
});
