import { loadTypographyConfig } from '../../src/config/load-typography-config';
import { RULE_CONFIG_LOAD_FAILED } from '../../src/types/rule-error.codes';

describe('loadTypographyConfig', () => {
  it('loads v1 config with required fields', () => {
    const config = loadTypographyConfig();

    expect('success' in config && config.success === false).toBe(false);
    if ('version' in config) {
      expect(config.version).toBe('typography/v1');
      expect(config.minimumBodyFontSizePx).toBe(12);
      expect(config.displayFontFamilies).toContain('Pacifico');
    }
  });

  it('returns structured error for missing config version', () => {
    const result = loadTypographyConfig('v999');

    expect(result).toEqual({
      success: false,
      errorCode: RULE_CONFIG_LOAD_FAILED,
      errorMessage: expect.stringContaining('v999'),
    });
  });
});
