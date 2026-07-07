import { Injectable, NotFoundException } from "@nestjs/common";
import type { ReportDetail } from "@ux-validator/shared-types";
import { ResourceOwnershipService } from "../../common/services/resource-ownership.service";
import { ReportRepository } from "../../infrastructure/database/repositories/report.repository";
import { ReportPdfService } from "./report-pdf.service";
import type { Finding } from "../../infrastructure/database/entities/finding.entity";

@Injectable()
export class ReportService {
  constructor(
    private readonly ownershipService: ResourceOwnershipService,
    private readonly reportRepository: ReportRepository,
    private readonly reportPdfService: ReportPdfService,
  ) {}

  async getReportForUser(
    userId: string,
    reportId: string,
  ): Promise<ReportDetail> {
    await this.ownershipService.assertReportOwner(userId, reportId);
    return this.loadReportDetail(reportId);
  }

  async exportReportForUser(userId: string, reportId: string): Promise<Buffer> {
    const detail = await this.getReportForUser(userId, reportId);
    return this.reportPdfService.generate(detail);
  }

  private async loadReportDetail(reportId: string): Promise<ReportDetail> {
    const detail = await this.reportRepository.findDetailById(reportId);
    if (!detail) {
      throw new NotFoundException({
        code: "NOT_FOUND",
        message: "Report not found.",
      });
    }

    return {
      id: detail.report.id,
      validationJobId: detail.report.validationJobId,
      executiveSummary: detail.report.executiveSummary,
      validationSummary: detail.report.validationSummary,
      strengths: detail.report.strengths,
      improvementAreas: detail.report.improvementAreas,
      recommendations: detail.report.recommendations,
      componentAnalysis: detail.report.componentAnalysis,
      scores: detail.scores.map((score) => ({
        scoreType: score.scoreType,
        scoreValue: score.scoreValue,
      })),
      findings: detail.findings.map((finding) => mapFinding(finding)),
      createdAt: detail.report.createdAt.toISOString(),
    };
  }
}

function mapFinding(finding: Finding): ReportDetail["findings"][number] {
  return {
    id: finding.id,
    source: finding.source as ReportDetail["findings"][number]["source"],
    category: finding.category,
    severity: finding.severity as ReportDetail["findings"][number]["severity"],
    title: finding.title,
    description: finding.description,
    reason: finding.reason,
    recommendation: finding.recommendation,
    impact: finding.impact,
    affectedComponentRef: finding.affectedComponentRef,
    ruleId: finding.ruleId,
  };
}
