import { runRuleValidation } from '../src/index';
import { RULE_VALIDATION_NO_DATASETS } from '../src/types/rule-error.codes';

describe('runRuleValidation', () => {
  it('returns error when no datasets provided', () => {
    const result = runRuleValidation({ jobId: 'job-1' });

    expect(result).toEqual({
      success: false,
      errorCode: RULE_VALIDATION_NO_DATASETS,
      errorMessage: expect.any(String),
    });
  });
});
