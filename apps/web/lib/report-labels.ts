import type { FindingSeverity } from "@ux-validator/shared-types";

const SCORE_TYPE_LABELS: Record<string, string> = {
  overall_ux: "Overall UX",
  accessibility: "Accessibility",
  visual_design: "Visual Design",
  consistency: "Consistency",
  content: "Content",
  heuristic: "Heuristic",
};

const SCORE_TYPE_ORDER = [
  "overall_ux",
  "accessibility",
  "visual_design",
  "consistency",
  "content",
  "heuristic",
] as const;

const SEVERITY_LABELS: Record<FindingSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
  informational: "Informational",
};

export function getScoreTypeLabel(scoreType: string): string {
  return SCORE_TYPE_LABELS[scoreType] ?? scoreType.replace(/_/g, " ");
}

export function getScoreTypeOrder(): readonly string[] {
  return SCORE_TYPE_ORDER;
}

export function getSeverityLabel(severity: FindingSeverity): string {
  return SEVERITY_LABELS[severity] ?? severity;
}

export function getScoreTone(score: number): "good" | "fair" | "poor" {
  if (score >= 80) {
    return "good";
  }
  if (score >= 60) {
    return "fair";
  }
  return "poor";
}
