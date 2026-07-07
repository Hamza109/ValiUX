import { FigmaRateLimitError, formatFigmaRateLimitMessage } from './figma-connector.interface';

describe('formatFigmaRateLimitMessage', () => {
  it('explains starter monthly limits when retry-after is long', () => {
    const error = new FigmaRateLimitError(undefined, {
      planTier: 'starter',
      retryAfterSeconds: 368_500,
    });

    expect(formatFigmaRateLimitMessage(error)).toMatch(/monthly API limit/i);
    expect(formatFigmaRateLimitMessage(error)).toMatch(/Duplicate the file/i);
  });

  it('formats short retry-after values in minutes', () => {
    const error = new FigmaRateLimitError(undefined, { retryAfterSeconds: 120 });

    expect(formatFigmaRateLimitMessage(error)).toMatch(/2 minute/i);
  });
});
