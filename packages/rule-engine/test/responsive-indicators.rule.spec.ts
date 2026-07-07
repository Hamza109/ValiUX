import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { loadLayoutConfig } from '../src/config/load-layout-config';
import { evaluateResponsiveIndicators } from '../src/validators/layout/responsive-indicators.rule';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('evaluateResponsiveIndicators', () => {
  const config = loadLayoutConfig();
  if ('success' in config) throw new Error('config failed');

  it('flags conflicting sizing', () => {
    const findings = evaluateResponsiveIndicators(
      loadFixture('conflicting-constraints.json').entries,
      config,
    );
    expect(findings.some((f) => f.ruleId === 'layout.responsive.conflicting_sizing')).toBe(true);
  });
});
