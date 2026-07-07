import { getJobErrorMessage } from '../src/job-error-messages';
import { JOB_ERROR_CODES } from '../src/job-error-codes';

describe('job-error-messages', () => {
  it('provides a message for every canonical job error code', () => {
    for (const code of JOB_ERROR_CODES) {
      expect(getJobErrorMessage(code).message.length).toBeGreaterThan(0);
    }
  });

  it('falls back to PIPELINE_FAILED for unknown codes', () => {
    expect(getJobErrorMessage('UNKNOWN_CODE').message).toBe(
      getJobErrorMessage('PIPELINE_FAILED').message,
    );
  });
});
