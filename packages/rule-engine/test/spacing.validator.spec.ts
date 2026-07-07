import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LayoutDataset } from '@ux-validator/design-extractor';
import { loadSpacingConfig } from '../src/config/load-spacing-config';
import { evaluateItemSpacing } from '../src/validators/spacing/item-spacing.rule';
import { runSpacingRules } from '../src/validators/spacing/spacing.validator';

function loadFixture(name: string): LayoutDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as LayoutDataset;
}

describe('evaluateItemSpacing', () => {
  const config = loadSpacingConfig();
  if ('success' in config) throw new Error('config failed');

  it('flags off-scale itemSpacing with Spacing category', () => {
    const findings = evaluateItemSpacing(loadFixture('off-scale-item-spacing.json').entries, config);
    expect(findings.some((f) => f.ruleId === 'spacing.item.off_scale')).toBe(true);
    expect(findings.every((f) => f.category === 'Spacing')).toBe(true);
  });
});

describe('runSpacingRules', () => {
  it('returns spacing findings for violation fixture', () => {
    const result = runSpacingRules({ layout: loadFixture('off-scale-item-spacing.json') });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.length).toBeGreaterThan(0);
      expect(result.findings.every((f) => f.category === 'Spacing')).toBe(true);
    }
  });

  it('returns empty for clean spacing', () => {
    const result = runSpacingRules({ layout: loadFixture('clean-spacing.json') });
    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'spacing/v1' });
  });

  it('skips non-auto-layout entries', () => {
    const result = runSpacingRules({ layout: loadFixture('clean-layout.json') });
    expect(result).toEqual({ success: true, findings: [], ruleSetVersion: 'spacing/v1' });
  });
});
