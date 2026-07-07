import Link from "next/link";
import type { ValidationJobDetail } from "@ux-validator/shared-types";
import { getJobErrorHint } from "@/lib/validation-job-messages";
import { getStageLabel } from "@/lib/validation-stage-labels";
import { Card, CardEyebrow } from "@/components/ui/Card";
import { ValidationJobStatusBadge } from "./ValidationJobStatusBadge";
import { ValidationStageStepper } from "./ValidationStageStepper";

interface ValidationJobProgressProps {
  job: ValidationJobDetail;
  isFetching?: boolean;
}

function formatTimestamp(value?: string): string | null {
  if (!value) {
    return null;
  }
  return new Date(value).toLocaleString();
}

export function ValidationJobProgress({
  job,
  isFetching = false,
}: ValidationJobProgressProps) {
  const percent = job.progress?.percentComplete ?? 0;

  return (
    <div className='grid gap-6 lg:grid-cols-3'>
      <div className='space-y-6 lg:col-span-1'>
        <Card className='p-6'>
          <CardEyebrow>Job Details</CardEyebrow>
          <div className='mt-4 space-y-5'>
            <div>
              <p className='text-xs font-medium text-ink-500'>Status</p>
              <div className='mt-1.5 flex items-center gap-3'>
                <ValidationJobStatusBadge status={job.status} />
                {isFetching &&
                  (job.status === "queued" || job.status === "running") && (
                    <span
                      className='text-xs text-ink-400 animate-pulse'
                      aria-live='polite'
                    >
                      Syncing...
                    </span>
                  )}
              </div>
            </div>

            <div>
              <p className='text-xs font-medium text-ink-500'>Job ID</p>
              <p className='mt-1 font-mono text-xs text-ink-900 break-all'>
                {job.jobId}
              </p>
            </div>

            {job.jobId && (
              <div>
                <p className='text-xs font-medium text-ink-500'>Target</p>
                <a
                  href={`https://www.figma.com/file/${job.jobId}`}
                  target='_blank'
                  rel='noreferrer'
                  className='mt-1 inline-block text-sm text-brand-600 hover:text-brand-700 hover:underline break-all line-clamp-2'
                >
                  Figma Design
                </a>
              </div>
            )}

            {job.startedAt && (
              <div>
                <p className='text-xs font-medium text-ink-500'>Started</p>
                <p className='mt-1 text-sm text-ink-900'>
                  {formatTimestamp(job.startedAt)}
                </p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className='lg:col-span-2'>
        <Card className='h-full p-6 sm:p-8'>
          <div className='flex items-center justify-between border-b border-ink-100 pb-4'>
            <h2 className='text-lg font-semibold text-ink-900'>
              Pipeline Execution
            </h2>
            {(job.status === "queued" || job.status === "running") && (
              <span className='font-mono text-sm font-medium text-brand-600'>
                {percent}%
              </span>
            )}
          </div>

          <div className='mt-6'>
            {(job.status === "queued" || job.status === "running") && (
              <div aria-live='polite'>
                {job.status === "queued" && !job.progress?.stage && (
                  <p className='sr-only'>Waiting to start</p>
                )}
                <div
                  role='progressbar'
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percent}
                  aria-label='Validation progress'
                  className='h-1.5 w-full overflow-hidden rounded-full bg-ink-100'
                >
                  <div
                    className='h-full rounded-full bg-brand-500 motion-safe:transition-all motion-safe:duration-500'
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <ValidationStageStepper currentStage={job.progress?.stage} />
              </div>
            )}

            {job.status === "completed" && (
              <div className='flex flex-col items-center justify-center py-12 text-center'>
                <div className='mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 ring-8 ring-emerald-50'>
                  <svg
                    viewBox='0 0 24 24'
                    fill='none'
                    className='h-8 w-8'
                    aria-hidden
                  >
                    <path
                      d='M20 6L9 17L4 12'
                      stroke='currentColor'
                      strokeWidth='2'
                      strokeLinecap='round'
                      strokeLinejoin='round'
                    />
                  </svg>
                </div>
                <h3 className='text-xl font-semibold text-ink-900'>
                  Analysis Complete
                </h3>
                <p className='mt-2 text-sm text-ink-500 max-w-sm'>
                  We've finished analyzing your design. The comprehensive UX
                  report is ready for review.
                </p>
                {job.reportId && (
                  <Link
                    href={`/reports/${job.reportId}`}
                    className='mt-8 inline-flex items-center justify-center rounded-control font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800 focus-visible:ring-brand-500 px-6 py-3 text-sm gap-2'
                  >
                    View UX Report
                    <svg
                      viewBox='0 0 20 20'
                      fill='currentColor'
                      className='h-4 w-4'
                    >
                      <path
                        fillRule='evenodd'
                        d='M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z'
                        clipRule='evenodd'
                      />
                    </svg>
                  </Link>
                )}
              </div>
            )}

            {job.status === "failed" && job.error && (
              <div
                role='alert'
                className='flex flex-col items-center justify-center py-10 text-center'
              >
                <div className='mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 ring-8 ring-rose-50'>
                  <svg
                    viewBox='0 0 24 24'
                    fill='none'
                    className='h-8 w-8'
                    aria-hidden
                  >
                    <path
                      d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
                      stroke='currentColor'
                      strokeWidth='2'
                      strokeLinecap='round'
                      strokeLinejoin='round'
                    />
                  </svg>
                </div>
                <h3 className='text-xl font-semibold text-rose-900'>
                  Analysis Failed
                </h3>
                <p className='mt-2 text-sm text-ink-600 max-w-md'>
                  {job.error.message}
                </p>
                {getJobErrorHint(job.error.code) && (
                  <p className='mt-4 rounded-control bg-rose-50 px-4 py-3 text-sm text-rose-800 border border-rose-100 max-w-md text-left'>
                    <span className='font-semibold block mb-1'>
                      Suggestion:
                    </span>
                    {getJobErrorHint(job.error.code)}
                  </p>
                )}
                <div className='mt-8'>
                  <Link
                    href='/dashboard'
                    className='inline-flex items-center justify-center rounded-control font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 border border-ink-200 bg-surface text-ink-700 shadow-sm hover:bg-ink-50 hover:border-ink-300 focus-visible:ring-brand-500 px-6 py-3 text-sm gap-2'
                  >
                    Return to Dashboard
                  </Link>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
