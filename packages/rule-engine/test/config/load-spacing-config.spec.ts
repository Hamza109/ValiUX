import { loadSpacingConfig } from '../../src/config/load-spacing-config';
import { RULE_SPACING_CONFIG_LOAD_FAILED } from '../../src/types/rule-error.codes';

describe('loadSpacingConfig', () => {
  it('loads v1 config', () => {
    const config = loadSpacingConfig();
    expect('success' in config && config.success === false).toBe(false);
    if ('version' in config) {
      expect(config.version).toBe('spacing/v1');
      expect(config.allowedSpacingScale).toContain(8);
    }
  });

  it('returns error for missing version', () => {
    const result = loadSpacingConfig('v999');
    expect(result).toEqual({
      success: false,
      errorCode: RULE_SPACING_CONFIG_LOAD_FAILED,
      errorMessage: expect.stringContaining('v999'),
    });
  });
});
