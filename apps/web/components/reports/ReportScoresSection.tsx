import type { ReportScoreDetail } from "@ux-validator/shared-types";
import {
  getScoreTone,
  getScoreTypeLabel,
  getScoreTypeOrder,
} from "@/lib/report-labels";
import { ReportSection } from "./ReportSection";

const TONE_STYLES = {
  good: "text-emerald-700 bg-emerald-50 ring-emerald-200",
  fair: "text-amber-800 bg-amber-50 ring-amber-200",
  poor: "text-rose-800 bg-rose-50 ring-rose-200",
} as const;

interface ReportScoresSectionProps {
  scores: ReportScoreDetail[];
}

export function ReportScoresSection({ scores }: ReportScoresSectionProps) {
  const scoreMap = new Map(
    scores.map((score) => [score.scoreType, score.scoreValue]),
  );
  const overall = scoreMap.get("overall_ux");

  return (
    <ReportSection
      title='UX Scores'
      description='Standardized scores across six validation dimensions (0–100).'
    >
      {overall !== undefined && (
        <div className='mb-8 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between rounded-control bg-surface-sunken p-6 border border-ink-100'>
          <div>
            <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500'>
              Overall UX Score
            </p>
            <p className='mt-1 text-5xl font-bold text-ink-900'>{overall}</p>
          </div>
          <span
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ring-1 ring-inset shadow-sm ${TONE_STYLES[getScoreTone(overall)]}`}
          >
            {getScoreTone(overall) === "good"
              ? "Strong"
              : getScoreTone(overall) === "fair"
                ? "Needs attention"
                : "Critical attention"}
          </span>
        </div>
      )}

      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {getScoreTypeOrder()
          .filter((type) => type !== "overall_ux")
          .map((scoreType) => {
            const value = scoreMap.get(scoreType);
            if (value === undefined) {
              return null;
            }
            const tone = getScoreTone(value);
            return (
              <div
                key={scoreType}
                className='rounded-control border border-ink-200 bg-surface px-5 py-4 shadow-sm'
              >
                <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500'>
                  {getScoreTypeLabel(scoreType)}
                </p>
                <p className='mt-2 text-3xl font-bold text-ink-900'>
                  {value}
                </p>
                <p
                  className={`mt-1 text-xs font-medium ${TONE_STYLES[tone].split(" ")[0]}`}
                >
                  {tone === "good"
                    ? "On track"
                    : tone === "fair"
                      ? "Review"
                      : "Improve"}
                </p>
              </div>
            );
          })}
      </div>
    </ReportSection>
  );
}
