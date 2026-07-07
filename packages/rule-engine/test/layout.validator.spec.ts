import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { runLayoutRules } from '../src/validators/layout/layout.validator';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('runLayoutRules', () => {
  it('returns layout findings for violation fixture', () => {
    const result = runLayoutRules({ layout: loadFixture('sibling-misalignment.json') });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.length).toBeGreaterThan(0);
      expect(result.findings.every((f) => f.category === 'Layout')).toBe(true);
      expect(result.findings.every((f) => f.category !== 'Spacing')).toBe(true);
    }
  });

  it('returns empty for clean layout', () => {
    const result = runLayoutRules({ layout: loadFixture('clean-layout.json') });
    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'layout/v1' });
  });

  it('returns empty for empty dataset', () => {
    const result = runLayoutRules({ layout: loadFixture('empty-layout.json') });
    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'layout/v1' });
  });
});
