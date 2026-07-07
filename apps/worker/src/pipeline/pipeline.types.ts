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

export interface StageFailure {
  ok: false;
  errorCode: string;
  errorMessage: string;
}

export interface StageSuccess {
  ok: true;
}

export type StageResult = StageSuccess | StageFailure;

export interface PipelineStage {
  readonly name: PipelineStageName;
  execute(ctx: PipelineContext): Promise<StageResult>;
}

export interface PipelineContext {
  jobId: string;
  userId: string;
  figmaFileId: string;
  figmaNodeId: string;
  token?: string;
  figmaNodesResponse?: import('@ux-validator/figma-connector').FigmaNodesResponse;
  extraction?: Extract<
    import('@ux-validator/design-extractor').DesignExtractionResult,
    { success: true }
  >;
  classification?: Extract<
    import('@ux-validator/component-classifier').ComponentClassificationResult,
    { success: true }
  >;
  ruleFindings?: import('@ux-validator/rule-engine').RuleFinding[];
  ruleFindingCount: number;
  aiFindings?: import('@ux-validator/ai-review').AiFinding[];
  aiFindingCount: number;
  scores?: import('@ux-validator/scoring').ScoreMap;
  reportId?: string;
}

export interface PipelineRunResult {
  success: true;
  reportId: string;
}

export interface PipelineRunFailure {
  success: false;
  errorCode: string;
  errorMessage: string;
  failedStage: PipelineStageName;
}

export type PipelineOrchestratorResult = PipelineRunResult | PipelineRunFailure;
