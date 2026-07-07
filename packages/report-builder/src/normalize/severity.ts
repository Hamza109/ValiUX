import type { ReportFinding, ReportSeverity } from '../types/report-finding.types';

export const SEVERITY_RANK: Record<ReportSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  informational: 4,
};

export function mapSeverity(severity: string): ReportSeverity {
  if (severity === 'info') {
    return 'informational';
  }

  if (
    severity === 'critical' ||
    severity === 'high' ||
    severity === 'medium' ||
    severity === 'low' ||
    severity === 'informational'
  ) {
    return severity;
  }

  throw new Error(`Invalid severity value: ${severity}`);
}

export function sortFindingsBySeverity(findings: ReportFinding[]): ReportFinding[] {
  return [...findings].sort(
    (left, right) => SEVERITY_RANK[left.severity] - SEVERITY_RANK[right.severity],
  );
}

export function filterFindingsBySeverity(
  findings: ReportFinding[],
  severities: ReportSeverity[],
): ReportFinding[] {
  const allowed = new Set(severities);
  return findings.filter((finding) => allowed.has(finding.severity));
}
