export type FindingSeverity =
  | 'critical'
  | 'high'
  | 'medium'
  | 'low'
  | 'informational';

export type FindingSource = 'rule_engine' | 'ai_review';

export interface ReportFindingDetail {
  id: string;
  source: FindingSource;
  category: string;
  severity: FindingSeverity;
  title: string;
  description: string;
  reason: string;
  recommendation: string;
  impact: string;
  affectedComponentRef: string | null;
  ruleId: string | null;
}

export interface ReportScoreDetail {
  scoreType: string;
  scoreValue: number;
}

export interface ReportDetail {
  id: string;
  validationJobId: string;
  executiveSummary: string;
  validationSummary: Record<string, unknown>;
  strengths: unknown[];
  improvementAreas: unknown[];
  recommendations: unknown[];
  componentAnalysis: unknown[];
  scores: ReportScoreDetail[];
  findings: ReportFindingDetail[];
  createdAt: string;
}
