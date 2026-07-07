export const AI_REVIEW_DIMENSIONS = [
  'visual_hierarchy',
  'cognitive_load',
  'discoverability',
  'information_architecture',
  'interaction_clarity',
  'user_guidance',
  'cta_effectiveness',
  'content_clarity',
  'error_prevention',
  'overall_usability',
] as const;

export type AiReviewDimension = (typeof AI_REVIEW_DIMENSIONS)[number];

export const AI_REVIEW_DIMENSION_LABELS: Record<AiReviewDimension, string> = {
  visual_hierarchy: 'Visual Hierarchy',
  cognitive_load: 'Cognitive Load',
  discoverability: 'Discoverability',
  information_architecture: 'Information Architecture',
  interaction_clarity: 'Interaction Clarity',
  user_guidance: 'User Guidance',
  cta_effectiveness: 'CTA Effectiveness',
  content_clarity: 'Content Clarity',
  error_prevention: 'Error Prevention',
  overall_usability: 'Overall Usability',
};

export function isAiReviewDimension(value: string): value is AiReviewDimension {
  return (AI_REVIEW_DIMENSIONS as readonly string[]).includes(value);
}
