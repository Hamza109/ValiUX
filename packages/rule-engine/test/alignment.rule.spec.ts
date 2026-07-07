import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { loadLayoutConfig } from '../src/config/load-layout-config';
import { evaluateAlignment } from '../src/validators/layout/alignment.rule';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('evaluateAlignment', () => {
  const config = loadLayoutConfig();
  if ('success' in config) throw new Error('config failed');

  it('flags sibling misalignment', () => {
    const findings = evaluateAlignment(loadFixture('sibling-misalignment.json').entries, config);
    expect(findings.some((f) => f.ruleId === 'layout.alignment.sibling_misalignment')).toBe(true);
    expect(findings.every((f) => f.category === 'Layout')).toBe(true);
  });
});
