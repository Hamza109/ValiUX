import { mapFigmaError } from '../src/pipeline/utils/error-mapper';
import { FigmaAuthError } from '@ux-validator/figma-connector';

describe('error-mapper', () => {
  it('maps figma auth errors to catalog message', () => {
    const mapped = mapFigmaError(new FigmaAuthError('invalid token'));
    expect(mapped.errorCode).toBe('FIGMA_AUTH_FAILED');
    expect(mapped.errorMessage).toMatch(/reconnect/i);
    expect(mapped.errorMessage).not.toContain('invalid token');
  });

  it('uses generic pipeline message for unknown errors', () => {
    const mapped = mapFigmaError(new Error('internal stack trace detail'));
    expect(mapped.errorCode).toBe('PIPELINE_FAILED');
    expect(mapped.errorMessage).not.toContain('stack trace');
  });
});
