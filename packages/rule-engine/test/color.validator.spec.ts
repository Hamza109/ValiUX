import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ColorDataset } from '@ux-validator/design-extractor';
import { runColorRules } from '../src/validators/color/color.validator';
import { RULE_COLORS_MISSING } from '../src/types/rule-error.codes';

function loadFixture(name: string): ColorDataset {
  return JSON.parse(readFileSync(join(__dirname, 'fixtures', name), 'utf-8')) as ColorDataset;
}

describe('runColorRules', () => {
  it('returns findings for violation fixtures with Colors category', () => {
    const result = runColorRules({ colors: loadFixture('low-contrast-pair.json') });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.length).toBeGreaterThan(0);
      expect(result.findings.every((f) => f.category === 'Colors')).toBe(true);
      expect(result.ruleSetVersion).toBe('color/v1');
    }
  });

  it('returns empty findings for clean fixture', () => {
    const result = runColorRules({ colors: loadFixture('clean-colors.json') });

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'color/v1',
    });
  });

  it('returns empty findings for empty dataset', () => {
    const result = runColorRules({ colors: loadFixture('empty-colors.json') });

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'color/v1',
    });
  });

  it('returns structured error when colors missing', () => {
    const result = runColorRules({ colors: undefined as never });

    expect(result).toEqual({
      success: false,
      errorCode: RULE_COLORS_MISSING,
      errorMessage: expect.any(String),
    });
  });
});
