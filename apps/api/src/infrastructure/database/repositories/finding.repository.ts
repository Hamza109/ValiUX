import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { ReportFinding } from '@ux-validator/report-builder';
import { Finding } from '../entities/finding.entity';

const SEVERITY_ORDER_SQL = `CASE severity
  WHEN 'critical' THEN 0
  WHEN 'high' THEN 1
  WHEN 'medium' THEN 2
  WHEN 'low' THEN 3
  WHEN 'informational' THEN 4
  ELSE 5
END`;

@Injectable()
export class FindingRepository {
  constructor(
    @InjectRepository(Finding)
    private readonly repo: Repository<Finding>,
  ) {}

  async createMany(reportId: string, findings: ReportFinding[]): Promise<void> {
    if (findings.length === 0) {
      return;
    }

    const rows = findings.map((finding) =>
      this.repo.create({
        reportId,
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

    await this.repo.save(rows);
  }

  async findByReportId(
    reportId: string,
    options?: { severities?: string[] },
  ): Promise<Finding[]> {
    const query = this.repo
      .createQueryBuilder('finding')
      .where('finding.report_id = :reportId', { reportId })
      .orderBy(SEVERITY_ORDER_SQL);

    if (options?.severities?.length) {
      query.andWhere('finding.severity IN (:...severities)', {
        severities: options.severities,
      });
    }

    return query.getMany();
  }
}
