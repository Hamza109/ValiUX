import type { ComponentClassificationDataset } from '@ux-validator/component-classifier';
import type { RuleFinding } from '@ux-validator/rule-engine';
import {
  AI_REVIEW_DIMENSION_LABELS,
  AI_REVIEW_DIMENSIONS,
  type AiReviewDimension,
} from '../types/ai-dimension.types';
import type { AiReviewExtraction } from '../types/ai-review-input.types';
import { ANTI_HALLUCINATION_INSTRUCTIONS } from './anti-hallucination';
import { summarizeExtraction } from './extraction-summary';
import { summarizeRuleFindings } from './rule-findings-summary';
import { cognitiveLoadPrompt } from './dimensions/cognitive-load.prompt';
import { contentClarityPrompt } from './dimensions/content-clarity.prompt';
import { ctaEffectivenessPrompt } from './dimensions/cta-effectiveness.prompt';
import { discoverabilityPrompt } from './dimensions/discoverability.prompt';
import { errorPreventionPrompt } from './dimensions/error-prevention.prompt';
import { informationArchitecturePrompt } from './dimensions/information-architecture.prompt';
import { interactionClarityPrompt } from './dimensions/interaction-clarity.prompt';
import { overallUsabilityPrompt } from './dimensions/overall-usability.prompt';
import { userGuidancePrompt } from './dimensions/user-guidance.prompt';
import { visualHierarchyPrompt } from './dimensions/visual-hierarchy.prompt';

const DIMENSION_PROMPTS: Record<AiReviewDimension, string> = {
  visual_hierarchy: visualHierarchyPrompt,
  cognitive_load: cognitiveLoadPrompt,
  discoverability: discoverabilityPrompt,
  information_architecture: informationArchitecturePrompt,
  interaction_clarity: interactionClarityPrompt,
  user_guidance: userGuidancePrompt,
  cta_effectiveness: ctaEffectivenessPrompt,
  content_clarity: contentClarityPrompt,
  error_prevention: errorPreventionPrompt,
  overall_usability: overallUsabilityPrompt,
};

export interface BuiltPrompt {
  systemPrompt: string;
  userPrompt: string;
  sparse: boolean;
}

export function buildAiReviewPrompt(input: {
  jobId: string;
  extraction: AiReviewExtraction;
  classification?: ComponentClassificationDataset;
  ruleFindings: RuleFinding[];
}): BuiltPrompt {
  const extractionSummary = summarizeExtraction(input.extraction, input.classification);
  const ruleSummary = summarizeRuleFindings(input.ruleFindings);

  const dimensionTasks = AI_REVIEW_DIMENSIONS.map((dimension) => {
    const label = AI_REVIEW_DIMENSION_LABELS[dimension];
    return `## ${label} (${dimension})\n${DIMENSION_PROMPTS[dimension]}`;
  }).join('\n\n');

  const outputSchema = `Return JSON:
{
  "findings": [
    {
      "dimension": "visual_hierarchy | cognitive_load | discoverability | information_architecture | interaction_clarity | user_guidance | cta_effectiveness | content_clarity | error_prevention | overall_usability",
      "severity": "critical | high | medium | low | info",
      "title": "string",
      "description": "string",
      "recommendation": "string (required, actionable improvement)",
      "reason": "string (required, cite extraction or rule context)",
      "impact": "string (required, user-facing consequence)",
      "confidence": "high | medium | low",
      "nodeId": "optional node id from context"
    }
  ]
}

Produce one finding per dimension when evidence supports analysis. Use low confidence and uncertainty language when SPARSE_DATA is true. Omit a dimension only when no evidence exists — otherwise include all required reasoning fields.`;

  const userPrompt = [
    `jobId: ${input.jobId}`,
    '',
    '## Extraction Summary',
    extractionSummary.text,
    '',
    '## Rule Engine Findings',
    ruleSummary,
    '',
    '## Dimension Tasks',
    dimensionTasks,
    '',
    '## Output Format',
    outputSchema,
  ].join('\n');

  return {
    systemPrompt: ANTI_HALLUCINATION_INSTRUCTIONS,
    userPrompt,
    sparse: extractionSummary.sparse,
  };
}
