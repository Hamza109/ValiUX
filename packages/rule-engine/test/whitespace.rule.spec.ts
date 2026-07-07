import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { loadLayoutConfig } from '../src/config/load-layout-config';
import { evaluateWhitespace } from '../src/validators/layout/whitespace.rule';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('evaluateWhitespace', () => {
  const config = loadLayoutConfig();
  if ('success' in config) throw new Error('config failed');

  it('flags overlapping elements with Layout category', () => {
    const findings = evaluateWhitespace(loadFixture('overlapping-elements.json').entries, config);
    expect(findings.some((f) => f.ruleId === 'layout.whitespace.overlap')).toBe(true);
    expect(findings.every((f) => f.category === 'Layout')).toBe(true);
    expect(findings.every((f) => f.category !== 'Spacing')).toBe(true);
  });
});
