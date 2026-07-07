export type ReportSeverity = 'critical' | 'high' | 'medium' | 'low' | 'informational';
export type ReportFindingSource = 'rule_engine' | 'ai_review';

export interface ReportFinding {
  id: string;
  source: ReportFindingSource;
  category: string;
  severity: ReportSeverity;
  title: string;
  description: string;
  reason: string;
  recommendation: string;
  impact: string;
  affectedComponentRef?: string;
  ruleId?: string;
  dimension?: string;
}
