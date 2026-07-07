import { SCORE_TYPES, computeScores } from '../src/index';

describe('computeScores', () => {
  it('returns six baseline scores at 100 when no findings provided', () => {
    const result = computeScores({
      jobId: 'job-1',
    });

    expect(result.success).toBe(true);
    for (const type of SCORE_TYPES) {
      expect(result.scores[type]).toBe(100);
    }
  });
});
