import type { ScoreMap } from '@ux-validator/scoring';
import {
  countFindingsBySeverity,
  deriveImprovementAreas,
  deriveRecommendations,
} from './derive-summaries';
import type { ReportFinding } from './types/report-finding.types';

export type { ReportFinding, ReportSeverity, ReportFindingSource } from './types/report-finding.types';

export { mergeFindings } from './normalize/merge-findings';
export { normalizeRuleFinding } from './normalize/normalize-rule-finding';
export { normalizeAiFinding } from './normalize/normalize-ai-finding';
export { mapSeverity, sortFindingsBySeverity, filterFindingsBySeverity } from './normalize/severity';

export interface ReportPayload {
  executiveSummary: string;
  validationSummary: Record<string, unknown>;
  strengths: unknown[];
  improvementAreas: unknown[];
  recommendations: unknown[];
  componentAnalysis: unknown[];
  scores: ScoreMap;
  findings: ReportFinding[];
}

export interface BuildReportInput {
  jobId: string;
  scores: ScoreMap;
  classifiedComponentCount: number;
  findings: ReportFinding[];
}

export function buildReport(input: BuildReportInput): ReportPayload {
  const findingCount = input.findings.length;
  const criticalCount = input.findings.filter((f) => f.severity === 'critical').length;
  const highCount = input.findings.filter((f) => f.severity === 'high').length;

  return {
    executiveSummary:
      findingCount === 0
        ? 'Validation completed with no prioritized findings. Scores reflect a clean baseline across all categories.'
        : `Validation identified ${findingCount} prioritized findings (${criticalCount} critical, ${highCount} high). Review scores and recommendations to guide design improvements.`,
    validationSummary: {
      jobId: input.jobId,
      classifiedComponentCount: input.classifiedComponentCount,
      pipelineVersion: 'v1',
      findingCount,
      findingsBySeverity: countFindingsBySeverity(input.findings),
      scores: input.scores,
    },
    strengths: [],
    improvementAreas: deriveImprovementAreas(input.findings),
    recommendations: deriveRecommendations(input.findings),
    componentAnalysis: [],
    scores: input.scores,
    findings: input.findings,
  };
}
