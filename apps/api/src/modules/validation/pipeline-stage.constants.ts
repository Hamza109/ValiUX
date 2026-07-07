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
