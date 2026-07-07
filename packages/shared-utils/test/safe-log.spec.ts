import { sanitizeForLog } from '../src/safe-log';

describe('sanitizeForLog', () => {
  it('redacts bearer tokens and sensitive keys', () => {
    const sanitized = sanitizeForLog({
      jobId: 'job-1',
      token: 'figd_secret_token_value',
      headers: {
        Authorization: 'Bearer abc.def.ghi',
      },
    }) as Record<string, unknown>;

    expect(sanitized.jobId).toBe('job-1');
    expect(sanitized.token).toBe('[REDACTED]');
    expect((sanitized.headers as Record<string, unknown>).Authorization).toBe('[REDACTED]');
  });

  it('redacts figma token patterns in strings', () => {
    expect(sanitizeForLog('failed with figd_abc123token')).toBe(
      'failed with figd_[REDACTED]',
    );
  });
});
