import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { DesignExtractionResult } from '@ux-validator/design-extractor';
import type { RuleFinding } from '@ux-validator/rule-engine';
import type { AiReviewConfig } from '../config/load-ai-review-config';

export type AiReviewExtraction = Extract<DesignExtractionResult, { success: true }>;

export interface AiReviewInput {
  jobId: string;
  extraction: AiReviewExtraction;
  classification?: ComponentClassificationDataset;
  ruleFindings: RuleFinding[];
  config?: AiReviewConfig;
}
