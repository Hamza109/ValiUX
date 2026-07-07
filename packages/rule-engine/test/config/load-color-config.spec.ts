import { loadColorConfig } from '../../src/config/load-color-config';
import { RULE_COLOR_CONFIG_LOAD_FAILED } from '../../src/types/rule-error.codes';

describe('loadColorConfig', () => {
  it('loads v1 config with required fields', () => {
    const config = loadColorConfig();

    expect('success' in config && config.success === false).toBe(false);
    if ('version' in config) {
      expect(config.version).toBe('color/v1');
      expect(config.wcagAaNormalTextRatio).toBe(4.5);
      expect(config.primaryPalette).toContain('#0066CC');
    }
  });

  it('returns structured error for missing config version', () => {
    const result = loadColorConfig('v999');

    expect(result).toEqual({
      success: false,
      errorCode: RULE_COLOR_CONFIG_LOAD_FAILED,
      errorMessage: expect.stringContaining('v999'),
    });
  });
});
