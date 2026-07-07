import type { ReportDetail } from "@ux-validator/shared-types";

export function createReportDetailFixture(
  overrides: Partial<ReportDetail> = {},
): ReportDetail {
  return {
    id: "report-1",
    validationJobId: "job-1",
    executiveSummary:
      "Validation identified 2 prioritized findings (0 critical, 1 high). Review scores and recommendations to guide design improvements.",
    validationSummary: {
      jobId: "job-1",
      classifiedComponentCount: 4,
      pipelineVersion: "v1",
      findingCount: 2,
      findingsBySeverity: { high: 1, medium: 1 },
    },
    strengths: ["Consistent spacing rhythm across primary sections"],
    improvementAreas: [
      "Body text too small: Users may struggle to read content on smaller devices.",
    ],
    recommendations: ["Increase body text to at least 14px."],
    componentAnalysis: [
      {
        componentRef: "200:1",
        componentType: "text",
        findingCount: 1,
        summary: "Typography issues detected",
      },
    ],
    scores: [
      { scoreType: "overall_ux", scoreValue: 80 },
      { scoreType: "accessibility", scoreValue: 85 },
      { scoreType: "visual_design", scoreValue: 75 },
      { scoreType: "consistency", scoreValue: 90 },
      { scoreType: "content", scoreValue: 88 },
      { scoreType: "heuristic", scoreValue: 82 },
    ],
    findings: [
      {
        id: "finding-1",
        source: "rule_engine",
        category: "typography",
        severity: "high",
        title: "Body text too small",
        description:
          "Body copy is below minimum readable size for mobile screens.",
        reason:
          "Extracted font size is 12px which is below the configured minimum.",
        recommendation: "Increase body text to at least 14px.",
        impact: "Users may struggle to read content on smaller devices.",
        affectedComponentRef: "200:1",
        ruleId: "typography.text_size.below_minimum",
      },
      {
        id: "finding-2",
        source: "ai_review",
        category: "visual_hierarchy",
        severity: "medium",
        title: "Competing emphasis elements",
        description:
          "Multiple headings compete for attention in the same container.",
        reason:
          "Typography sample shows three bold headings in one parent frame.",
        recommendation:
          "Reduce the number of emphasized headings in the hero section.",
        impact: "Users may not identify the primary message quickly.",
        affectedComponentRef: "200:2",
        ruleId: null,
      },
    ],
    createdAt: "2026-07-06T10:00:25.000Z",
    ...overrides,
  };
}
