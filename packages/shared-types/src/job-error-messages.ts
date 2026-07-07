import type { JobErrorCode } from './job-error-codes';

export interface JobErrorDetail {
  message: string;
  recoveryHint?: string;
}

const JOB_ERROR_MESSAGES: Record<JobErrorCode, JobErrorDetail> = {
  INVALID_JOB_TARGET: {
    message: 'This validation job is missing a Figma frame target.',
    recoveryHint: 'Submit a frame URL that includes node-id.',
  },
  FIGMA_AUTH_FAILED: {
    message: 'Figma authentication failed. Reconnect your account in Settings.',
    recoveryHint: 'Open Settings and verify your Figma personal access token.',
  },
  FIGMA_FILE_NOT_FOUND: {
    message: 'The linked Figma file or frame could not be found.',
    recoveryHint: 'Confirm you have access to the file and the frame still exists.',
  },
  FIGMA_RATE_LIMITED: {
    message: 'Figma API rate limit reached. Please try again later.',
    recoveryHint: 'Wait a few minutes before re-running validation.',
  },
  FIGMA_API_ERROR: {
    message: 'Figma API request failed. Please try again.',
    recoveryHint: 'If the problem persists, check Figma status and your connection.',
  },
  DESIGN_EXTRACTION_FAILED: {
    message: 'Design extraction failed for the selected frame.',
    recoveryHint: 'Try a different frame or simplify the selection.',
  },
  COMPONENT_CLASSIFICATION_FAILED: {
    message: 'Component classification failed for the extracted design.',
    recoveryHint: 'Ensure the frame contains recognizable UI components.',
  },
  RULE_VALIDATION_FAILED: {
    message: 'Rule validation could not complete.',
    recoveryHint: 'Retry validation or contact support if this continues.',
  },
  AI_REVIEW_FAILED: {
    message: 'AI review could not complete.',
    recoveryHint: 'Retry validation later.',
  },
  REPORT_GENERATION_FAILED: {
    message: 'Report generation failed before completion.',
    recoveryHint: 'Retry validation. Your design data was processed but the report was not saved.',
  },
  PIPELINE_FAILED: {
    message: 'An unexpected validation error occurred.',
    recoveryHint: 'Retry validation or contact support if this continues.',
  },
};

export function getJobErrorMessage(code: string): JobErrorDetail {
  if (code in JOB_ERROR_MESSAGES) {
    return JOB_ERROR_MESSAGES[code as JobErrorCode];
  }
  return JOB_ERROR_MESSAGES.PIPELINE_FAILED;
}

export function getJobErrorHint(code: string): string | undefined {
  return getJobErrorMessage(code).recoveryHint;
}

export { JOB_ERROR_MESSAGES };
