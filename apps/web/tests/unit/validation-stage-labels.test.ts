import { describe, it, expect } from 'vitest';
import { getStageLabel, PIPELINE_STAGE_NAMES } from '@/lib/validation-stage-labels';

describe('validation-stage-labels', () => {
  it('returns non-empty labels for all pipeline stages', () => {
    for (const stage of PIPELINE_STAGE_NAMES) {
      expect(getStageLabel(stage).length).toBeGreaterThan(0);
    }
  });

  it('returns fallback label for unknown stage', () => {
    expect(getStageLabel('unknown_stage')).toBe('Processing validation');
  });
});
