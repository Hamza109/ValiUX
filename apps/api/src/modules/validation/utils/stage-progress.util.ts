import {
  PIPELINE_STAGE_NAMES,
  type PipelineStageName,
} from '../pipeline-stage.constants';

export function stageToPercentComplete(stage: PipelineStageName | null | undefined): number {
  if (!stage) {
    return 0;
  }

  const index = PIPELINE_STAGE_NAMES.indexOf(stage);
  if (index < 0) {
    return 0;
  }

  return Math.round(((index + 1) / PIPELINE_STAGE_NAMES.length) * 100);
}
