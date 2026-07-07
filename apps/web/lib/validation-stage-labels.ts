export const PIPELINE_STAGE_NAMES = [
  'url_validation',
  'figma_fetch',
  'design_extraction',
  'component_classification',
  'rule_validation',
  'ai_review',
  'scoring',
  'report_generation',
] as const;

export type PipelineStageName = (typeof PIPELINE_STAGE_NAMES)[number];

const STAGE_LABELS: Record<PipelineStageName, string> = {
  url_validation: 'Validating job target',
  figma_fetch: 'Fetching Figma design',
  design_extraction: 'Extracting design data',
  component_classification: 'Classifying components',
  rule_validation: 'Running UX rules',
  ai_review: 'Running AI review',
  scoring: 'Computing UX scores',
  report_generation: 'Generating report',
};

export function getStageLabel(stage: string): string {
  if (stage in STAGE_LABELS) {
    return STAGE_LABELS[stage as PipelineStageName];
  }
  return 'Processing validation';
}
