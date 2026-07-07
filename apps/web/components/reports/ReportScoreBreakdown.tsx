"use client";

import type { ReportScoreDetail } from "@ux-validator/shared-types";
import {
  getScoreTone,
  getScoreTypeLabel,
  getScoreTypeOrder,
} from "@/lib/report-labels";
import { ReportSection } from "./ReportSection";

const BAR_TONES = {
  good: "bg-emerald-500",
  fair: "bg-amber-500",
  poor: "bg-rose-500",
} as const;

interface ReportScoreBreakdownProps {
  scores: ReportScoreDetail[];
  activeScoreType: string | null;
  onSelectScoreType: (scoreType: string) => void;
}

export function ReportScoreBreakdown({
  scores,
  activeScoreType,
  onSelectScoreType,
}: ReportScoreBreakdownProps) {
  const scoreMap = new Map(
    scores.map((score) => [score.scoreType, score.scoreValue]),
  );

  return (
    <ReportSection
      title='Category Score Breakdown'
      description='Select a category to jump to related findings.'
    >
      <div className='sr-only'>
        <table>
          <caption>Category scores</caption>
          <thead>
            <tr>
              <th scope='col'>Category</th>
              <th scope='col'>Score</th>
            </tr>
          </thead>
          <tbody>
            {getScoreTypeOrder().map((scoreType) => {
              const value = scoreMap.get(scoreType);
              if (value === undefined) {
                return null;
              }
              return (
                <tr key={scoreType}>
                  <td>{getScoreTypeLabel(scoreType)}</td>
                  <td>{value}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className='space-y-3'>
        {getScoreTypeOrder().map((scoreType) => {
          const value = scoreMap.get(scoreType);
          if (value === undefined) {
            return null;
          }
          const tone = getScoreTone(value);
          const isActive = activeScoreType === scoreType;
          const isOverall = scoreType === "overall_ux";

          return (
            <button
              key={scoreType}
              type='button'
              onClick={() => onSelectScoreType(scoreType)}
              aria-pressed={isActive}
              className={`w-full rounded-control border px-5 py-4 text-left transition focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 ${
                isActive
                  ? "border-brand-300 bg-brand-50 shadow-sm"
                  : "border-ink-200 bg-surface hover:border-ink-300 hover:bg-ink-50"
              }`}
            >
              <div className='mb-3 flex items-center justify-between gap-3'>
                <span className='text-sm font-semibold text-ink-900'>
                  {getScoreTypeLabel(scoreType)}
                  {isOverall ? " (summary)" : ""}
                </span>
                <span className='text-sm font-bold text-ink-900'>
                  {value}
                </span>
              </div>
              <div
                className='h-2 overflow-hidden rounded-full bg-ink-100'
                aria-hidden
              >
                <div
                  className={`h-full rounded-full ${BAR_TONES[tone]}`}
                  style={{ width: `${value}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </ReportSection>
  );
}
