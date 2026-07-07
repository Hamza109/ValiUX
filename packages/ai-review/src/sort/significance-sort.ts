import type { AiFinding, AiFindingConfidence, AiFindingSeverity } from '../types/ai-finding.types';

const SEVERITY_RANK: Record<AiFindingSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

const CONFIDENCE_RANK: Record<AiFindingConfidence, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function confidenceRank(confidence: AiFindingConfidence | undefined): number {
  return confidence ? CONFIDENCE_RANK[confidence] : 3;
}

export function sortAiFindingsBySignificance(findings: AiFinding[]): AiFinding[] {
  return [...findings].sort((left, right) => {
    const severityDelta = SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity];
    if (severityDelta !== 0) {
      return severityDelta;
    }

    return confidenceRank(left.confidence) - confidenceRank(right.confidence);
  });
}
