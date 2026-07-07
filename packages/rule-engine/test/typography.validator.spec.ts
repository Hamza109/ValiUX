import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TypographyDataset } from '@ux-validator/design-extractor';
import { runTypographyRules } from '../src/validators/typography/typography.validator';
import { RULE_TYPOGRAPHY_MISSING } from '../src/types/rule-error.codes';

function loadFixture(name: string): TypographyDataset {
  return JSON.parse(
    readFileSync(join(__dirname, 'fixtures', name), 'utf-8'),
  ) as TypographyDataset;
}

describe('runTypographyRules', () => {
  it('returns findings for violation fixtures with Typography category', () => {
    const result = runTypographyRules({ typography: loadFixture('hierarchy-flat-sizes.json') });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.findings.length).toBeGreaterThan(0);
      expect(result.findings.every((f) => f.category === 'Typography')).toBe(true);
      expect(result.ruleSetVersion).toBe('typography/v1');
    }
  });

  it('returns empty findings for clean fixture', () => {
    const result = runTypographyRules({ typography: loadFixture('clean-typography-scale.json') });

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'typography/v1',
    });
  });

  it('returns empty findings for empty dataset', () => {
    const result = runTypographyRules({ typography: loadFixture('empty-typography.json') });

    expect(result).toEqual({
      success: true,
      findings: [],
      ruleSetVersion: 'typography/v1',
    });
  });

  it('returns structured error when typography is missing', () => {
    const result = runTypographyRules({ typography: undefined as never });

    expect(result).toEqual({
      success: false,
      errorCode: RULE_TYPOGRAPHY_MISSING,
      errorMessage: expect.any(String),
    });
  });

  it('does not throw on invalid boundary input', () => {
    expect(() =>
      runTypographyRules({
        typography: {
          fileId: 'f',
          rootNodeId: '',
          hierarchyRootNodeId: 'r',
          entries: [],
          extractedAt: '2026-01-01',
        },
      }),
    ).not.toThrow();
  });
});
