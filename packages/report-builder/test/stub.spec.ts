import { buildReport } from '../src/index';
import { SCORE_TYPES } from '@ux-validator/scoring';

describe('buildReport', () => {
  it('returns report payload with scores and empty findings', () => {
    const scores = SCORE_TYPES.reduce(
      (acc, type) => {
        acc[type] = 100;
        return acc;
      },
      {} as Record<(typeof SCORE_TYPES)[number], number>,
    );

    const payload = buildReport({
      jobId: 'job-1',
      scores,
      classifiedComponentCount: 3,
      findings: [],
    });

    expect(payload.executiveSummary).toContain('no prioritized findings');
    expect(payload.findings).toEqual([]);
    expect(payload.scores.overall_ux).toBe(100);
    expect(payload.validationSummary).toMatchObject({
      jobId: 'job-1',
      classifiedComponentCount: 3,
      findingCount: 0,
    });
  });
});
