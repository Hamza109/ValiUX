import { stageToPercentComplete } from '../src/modules/validation/utils/stage-progress.util';

describe('stageToPercentComplete', () => {
  it('maps each pipeline stage to expected percent', () => {
    expect(stageToPercentComplete('url_validation')).toBe(13);
    expect(stageToPercentComplete('figma_fetch')).toBe(25);
    expect(stageToPercentComplete('design_extraction')).toBe(38);
    expect(stageToPercentComplete('component_classification')).toBe(50);
    expect(stageToPercentComplete('rule_validation')).toBe(63);
    expect(stageToPercentComplete('ai_review')).toBe(75);
    expect(stageToPercentComplete('scoring')).toBe(88);
    expect(stageToPercentComplete('report_generation')).toBe(100);
  });

  it('returns 0 for unknown or null stage', () => {
    expect(stageToPercentComplete(null)).toBe(0);
    expect(stageToPercentComplete('unknown' as never)).toBe(0);
  });
});
