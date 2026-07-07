import type { ReportFinding } from './types/report-finding.types';

export function deriveImprovementAreas(findings: ReportFinding[]): string[] {
  return findings
    .filter((finding) => finding.severity === 'critical' || finding.severity === 'high')
    .slice(0, 10)
    .map((finding) => `${finding.title}: ${finding.impact}`);
}

export function deriveRecommendations(findings: ReportFinding[]): string[] {
  return findings
    .slice(0, 10)
    .map((finding) => finding.recommendation)
    .filter((value, index, array) => array.indexOf(value) === index);
}

export function countFindingsBySeverity(
  findings: ReportFinding[],
): Record<string, number> {
  return findings.reduce<Record<string, number>>((counts, finding) => {
    counts[finding.severity] = (counts[finding.severity] ?? 0) + 1;
    return counts;
  }, {});
}
