import { loadLayoutConfig } from '../../src/config/load-layout-config';
import { RULE_LAYOUT_CONFIG_LOAD_FAILED } from '../../src/types/rule-error.codes';

describe('loadLayoutConfig', () => {
  it('loads v1 config', () => {
    const config = loadLayoutConfig();
    expect('success' in config && config.success === false).toBe(false);
    if ('version' in config) {
      expect(config.version).toBe('layout/v1');
      expect(config.gridStepPx).toBe(8);
    }
  });

  it('returns error for missing version', () => {
    const result = loadLayoutConfig('v999');
    expect(result).toEqual({
      success: false,
      errorCode: RULE_LAYOUT_CONFIG_LOAD_FAILED,
      errorMessage: expect.stringContaining('v999'),
    });
  });
});
