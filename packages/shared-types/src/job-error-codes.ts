export const JOB_ERROR_CODES = [
  'INVALID_JOB_TARGET',
  'FIGMA_AUTH_FAILED',
  'FIGMA_FILE_NOT_FOUND',
  'FIGMA_RATE_LIMITED',
  'FIGMA_API_ERROR',
  'DESIGN_EXTRACTION_FAILED',
  'COMPONENT_CLASSIFICATION_FAILED',
  'RULE_VALIDATION_FAILED',
  'AI_REVIEW_FAILED',
  'REPORT_GENERATION_FAILED',
  'PIPELINE_FAILED',
] as const;

export type JobErrorCode = (typeof JOB_ERROR_CODES)[number];

export function isJobErrorCode(value: string): value is JobErrorCode {
  return (JOB_ERROR_CODES as readonly string[]).includes(value);
}
