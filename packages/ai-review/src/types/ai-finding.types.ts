import type { AiReviewDimension } from './ai-dimension.types';

export type AiFindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';
export type AiFindingConfidence = 'high' | 'medium' | 'low';

/**
 * US-032 API boundary: `runAiReview()` returns findings where description,
 * recommendation, reason, and impact are populated (min 10 chars each).
 */
export interface AiFinding {
  id: string;
  source: 'ai_review';
  category: string;
  severity: AiFindingSeverity;
  title: string;
  description: string;
  recommendation?: string;
  reason?: string;
  impact?: string;
  nodeId?: string;
  confidence?: AiFindingConfidence;
  dimension?: AiReviewDimension;
}
