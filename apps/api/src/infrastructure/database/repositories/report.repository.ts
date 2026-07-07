import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ReportPayload } from '@ux-validator/report-builder';
import { SCORE_TYPES } from '@ux-validator/scoring';
import { Finding } from '../entities/finding.entity';
import { Report } from '../entities/report.entity';
import { ReportScore } from '../entities/report-score.entity';

@Injectable()
export class ReportRepository {
  constructor(
    @InjectRepository(Report)
    private readonly repo: Repository<Report>,
    @InjectRepository(ReportScore)
    private readonly scoreRepo: Repository<ReportScore>,
    @InjectRepository(Finding)
    private readonly findingRepo: Repository<Finding>,
  ) {}

  async findById(id: string): Promise<Report | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findDetailById(id: string): Promise<{
    report: Report;
    scores: ReportScore[];
    findings: Finding[];
  } | null> {
    const report = await this.repo.findOne({ where: { id } });
    if (!report) {
      return null;
    }

    const [scores, findings] = await Promise.all([
      this.scoreRepo.find({ where: { reportId: id } }),
      this.findingRepo
        .createQueryBuilder('finding')
        .where('finding.report_id = :reportId', { reportId: id })
        .orderBy(`CASE finding.severity
          WHEN 'critical' THEN 0
          WHEN 'high' THEN 1
          WHEN 'medium' THEN 2
          WHEN 'low' THEN 3
          WHEN 'informational' THEN 4
          ELSE 5
        END`)
        .getMany(),
    ]);

    return { report, scores, findings };
  }

  async createFromPayload(
    jobId: string,
    userId: string,
    payload: ReportPayload,
  ): Promise<Report> {
    return this.repo.manager.transaction(async (manager) => {
      const report = manager.create(Report, {
        validationJobId: jobId,
        userId,
        executiveSummary: payload.executiveSummary,
        validationSummary: {
          ...payload.validationSummary,
          scores: payload.scores,
        },
        strengths: payload.strengths,
        improvementAreas: payload.improvementAreas,
        recommendations: payload.recommendations,
        componentAnalysis: payload.componentAnalysis,
      });

      const savedReport = await manager.save(report);

      const scoreRows = SCORE_TYPES.map((scoreType) =>
        manager.create(ReportScore, {
          reportId: savedReport.id,
          scoreType,
          scoreValue: payload.scores[scoreType],
        }),
      );
      await manager.save(scoreRows);

      if (payload.findings.length > 0) {
        const findingRows = payload.findings.map((finding) =>
          manager.create(Finding, {
            reportId: savedReport.id,
            source: finding.source,
            category: finding.category,
            severity: finding.severity,
            title: finding.title,
            description: finding.description,
            reason: finding.reason,
            recommendation: finding.recommendation,
            impact: finding.impact,
            affectedComponentRef: finding.affectedComponentRef ?? null,
            ruleId: finding.ruleId ?? null,
          }),
        );
        await manager.save(findingRows);
      }

      return savedReport;
    });
  }
}
