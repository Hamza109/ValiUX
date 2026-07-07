import { loadAccessibilityConfig } from '../../src/config/load-accessibility-config';
import { RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED } from '../../src/types/rule-error.codes';

describe('loadAccessibilityConfig', () => {
  it('loads accessibility/v1 config with expected thresholds', () => {
    const result = loadAccessibilityConfig();

    expect('success' in result).toBe(false);
    if ('success' in result) {
      return;
    }

    expect(result.version).toBe('accessibility/v1');
    expect(result.wcagAaNormalTextRatio).toBe(4.5);
    expect(result.minTouchTargetPx).toBe(44);
    expect(result.minBodyTextSizePx).toBe(12);
    expect(result.excludedTypographyRoles).toEqual(['heading', 'caption']);
  });

  it('returns failure for missing config version', () => {
    const result = loadAccessibilityConfig('missing');

    expect(result).toEqual({
      success: false,
      errorCode: RULE_ACCESSIBILITY_CONFIG_LOAD_FAILED,
      errorMessage: expect.stringContaining('missing'),
    });
  });
});
