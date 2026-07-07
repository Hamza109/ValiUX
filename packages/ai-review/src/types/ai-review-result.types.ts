import type { AiFinding } from './ai-finding.types';

export interface AiReviewSuccess {
  success: true;
  findings: AiFinding[];
}

export interface AiReviewFailure {
  success: false;
  errorCode: string;
  errorMessage: string;
}

export type AiReviewResult = AiReviewSuccess | AiReviewFailure;
