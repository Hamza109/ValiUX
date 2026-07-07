import { buildReportPdfHtml } from "../../../src/modules/report/templates/report-pdf.template";
import type { ReportDetail } from "@ux-validator/shared-types";

const detail: ReportDetail = {
  id: "report-1",
  validationJobId: "job-1",
  executiveSummary: "Summary text",
  validationSummary: { findingCount: 1 },
  strengths: ["Strong spacing"],
  improvementAreas: ["Improve contrast"],
  recommendations: ["Increase contrast ratio"],
  componentAnalysis: [
    { componentRef: "1:2", componentType: "button", findingCount: 1 },
  ],
  scores: [{ scoreType: "overall_ux", scoreValue: 80 }],
  findings: [
    {
      id: "f-1",
      source: "rule_engine",
      category: "color",
      severity: "high",
      title: "Low contrast",
      description: "Text contrast is too low",
      reason: "Measured ratio below threshold",
      recommendation: "Darken text color",
      impact: "Hard to read",
      affectedComponentRef: "1:2",
      ruleId: "color.contrast",
    },
  ],
  createdAt: "2026-07-06T10:00:00.000Z",
};

describe("buildReportPdfHtml", () => {
  it("includes all BRD report sections", () => {
    const html = buildReportPdfHtml(detail);

    expect(html).toContain("Executive Summary");
    expect(html).toContain("Scores");
    expect(html).toContain("Strengths");
    expect(html).toContain("Improvement Areas");
    expect(html).toContain("Detected Issues");
    expect(html).toContain("Recommendations");
    expect(html).toContain("Component Analysis");
    expect(html).toContain("Validation Summary");
    expect(html).toContain("Low contrast");
  });
});
