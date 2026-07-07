import type { AiFinding } from '@ux-validator/ai-review';
import type { RuleFinding, RuleCategory } from '@ux-validator/rule-engine';
import type { ScoreType } from '../types/scoring.types';

export function mapRuleCategoryToScoreType(category: RuleCategory): ScoreType | undefined {
  switch (category) {
    case 'Accessibility':
      return 'accessibility';
    case 'Typography':
    case 'Colors':
    case 'Layout':
    case 'Spacing':
    case 'Visual Hierarchy':
      return 'visual_design';
    case 'Consistency':
      return 'consistency';
    case 'Content':
      return 'content';
    case 'UX Heuristics':
      return 'heuristic';
    case 'Forms':
    case 'Buttons':
    case 'Navigation':
      return 'heuristic';
    default:
      return undefined;
  }
}

export function mapRuleFindingToScoreType(finding: RuleFinding): ScoreType | undefined {
  return mapRuleCategoryToScoreType(finding.category);
}

export function mapAiFindingToScoreType(finding: AiFinding): ScoreType | undefined {
  switch (finding.dimension) {
    case 'visual_hierarchy':
    case 'cognitive_load':
      return 'visual_design';
    case 'content_clarity':
    case 'user_guidance':
      return 'content';
    case 'discoverability':
    case 'information_architecture':
    case 'interaction_clarity':
    case 'cta_effectiveness':
    case 'error_prevention':
    case 'overall_usability':
      return 'heuristic';
    default:
      return 'heuristic';
  }
}
