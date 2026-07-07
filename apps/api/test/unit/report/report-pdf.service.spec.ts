import { ReportPdfService } from "../../../src/modules/report/report-pdf.service";
import type { ReportDetail } from "@ux-validator/shared-types";

const detail: ReportDetail = {
  id: "report-1",
  validationJobId: "job-1",
  executiveSummary: "Summary",
  validationSummary: { findingCount: 0 },
  strengths: [],
  improvementAreas: [],
  recommendations: [],
  componentAnalysis: [],
  scores: [{ scoreType: "overall_ux", scoreValue: 90 }],
  findings: [],
  createdAt: "2026-07-06T10:00:00.000Z",
};

describe("ReportPdfService", () => {
  it("generates a PDF buffer with magic bytes", async () => {
    const service = new ReportPdfService();
    const buffer = await service.generate(detail);

    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
    expect(buffer.length).toBeGreaterThan(100);
  });
});
