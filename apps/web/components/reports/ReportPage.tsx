"use client";

import Link from "next/link";
import { useRef } from "react";
import type { ReportDetail } from "@ux-validator/shared-types";
import { getScoreTypeLabel } from "@/lib/report-labels";
import { useReportCategoryFilter } from "@/hooks/useReportCategoryFilter";
import { ReportComponentAnalysis } from "./ReportComponentAnalysis";
import { ReportExecutiveSummary } from "./ReportExecutiveSummary";
import { ReportExportButton } from "./ReportExportButton";
import { ReportFindingsSection } from "./ReportFindingsSection";
import {
  ReportImprovementAreas,
  ReportStrengthsSection,
} from "./ReportStrengthsSection";
import { ReportRecommendationsSection } from "./ReportRecommendationsSection";
import { ReportScoreBreakdown } from "./ReportScoreBreakdown";
import { ReportScoresSection } from "./ReportScoresSection";
import { ReportValidationSummary } from "./ReportValidationSummary";

interface ReportPageProps {
  report: ReportDetail;
}

export function ReportPage({ report }: ReportPageProps) {
  const findingsRef = useRef<HTMLDivElement>(null);
  const { activeScoreType, categoryFilter, selectScoreType, clearFilter } =
    useReportCategoryFilter();

  function handleSelectScoreType(scoreType: string) {
    selectScoreType(scoreType);
    if (scoreType !== "overall_ux") {
      requestAnimationFrame(() => {
        findingsRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  }

  const activeFilterLabel =
    activeScoreType && activeScoreType !== "overall_ux"
      ? getScoreTypeLabel(activeScoreType)
      : null;

  return (
    <div className='space-y-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
        <div>
          <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600'>
            Validation Report
          </p>
          <h1 className='mt-2 text-3xl font-bold tracking-tight text-ink-900'>
            UX Validation Results
          </h1>
          <p className='mt-2 text-sm text-ink-500'>
            Generated {new Date(report.createdAt).toLocaleString()}
          </p>
          <Link
            href={`/validations/${report.validationJobId}`}
            className='mt-3 inline-flex text-sm font-medium text-brand-600 hover:text-brand-700'
          >
            ← Back to validation job
          </Link>
        </div>
        <ReportExportButton reportId={report.id} />
      </div>

      <div className='grid gap-6 lg:grid-cols-1'>
        <ReportExecutiveSummary summary={report.executiveSummary} />
        <ReportScoresSection scores={report.scores} />
        <ReportScoreBreakdown
          scores={report.scores}
          activeScoreType={activeScoreType}
          onSelectScoreType={handleSelectScoreType}
        />
        <ReportStrengthsSection strengths={report.strengths} />
        <ReportImprovementAreas improvementAreas={report.improvementAreas} />
        <div ref={findingsRef}>
          <ReportFindingsSection
            findings={report.findings}
            categoryFilter={categoryFilter}
            activeFilterLabel={activeFilterLabel}
            onClearFilter={clearFilter}
          />
        </div>
        <ReportRecommendationsSection
          recommendations={report.recommendations}
        />
        <ReportComponentAnalysis componentAnalysis={report.componentAnalysis} />
        <ReportValidationSummary validationSummary={report.validationSummary} />
      </div>
    </div>
  );
}
