import Link from "next/link";
import type {
  ValidationJobStatus,
  ValidationJobSummary,
} from "@ux-validator/shared-types";
import { ValidationJobStatusBadge } from "./ValidationJobStatusBadge";
import { Card } from "@/components/ui/Card";

function truncateUrl(url: string, max = 56): string {
  if (url.length <= max) {
    return url;
  }
  return `${url.slice(0, max - 1)}…`;
}

function jobHref(job: ValidationJobSummary): string {
  if (job.status === "completed" && job.reportId) {
    return `/reports/${job.reportId}`;
  }
  return `/validations/${job.id}`;
}

function actionLabel(job: ValidationJobSummary): string {
  if (job.status === "completed" && job.reportId) {
    return "View report";
  }
  return "View job";
}

interface ValidationJobListProps {
  items: ValidationJobSummary[];
}

export function ValidationJobList({ items }: ValidationJobListProps) {
  return (
    <>
      <div className='hidden overflow-hidden rounded-card border border-ink-200/70 bg-surface shadow-card md:block'>
        <table className='min-w-full text-left text-sm'>
          <thead className='border-b border-ink-200/70 bg-surface-sunken text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500'>
            <tr>
              <th scope='col' className='px-4 py-3'>
                Status
              </th>
              <th scope='col' className='px-4 py-3'>
                Figma URL
              </th>
              <th scope='col' className='px-4 py-3'>
                Created
              </th>
              <th scope='col' className='px-4 py-3'>
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {items.map((job) => (
              <tr
                key={job.id}
                className='transition-colors hover:bg-ink-50/50'
              >
                <td className='px-4 py-3'>
                  <ValidationJobStatusBadge
                    status={job.status as ValidationJobStatus}
                  />
                </td>
                <td className='px-4 py-3'>
                  <span title={job.figmaUrl} className='text-ink-700 font-medium'>
                    {truncateUrl(job.figmaUrl)}
                  </span>
                </td>
                <td className='px-4 py-3 text-ink-500'>
                  {new Date(job.createdAt).toLocaleString()}
                </td>
                <td className='px-4 py-3'>
                  <Link
                    href={jobHref(job)}
                    className='font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded'
                  >
                    {actionLabel(job)}
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className='space-y-3 md:hidden'>
        {items.map((job) => (
          <li key={job.id}>
            <Card className='p-4'>
              <div className='flex items-center justify-between gap-3'>
                <ValidationJobStatusBadge
                  status={job.status as ValidationJobStatus}
                />
                <time className='text-xs text-ink-500'>
                  {new Date(job.createdAt).toLocaleDateString()}
                </time>
              </div>
              <p className='mt-3 break-all text-sm font-medium text-ink-800'>
                {truncateUrl(job.figmaUrl, 80)}
              </p>
              <Link
                href={jobHref(job)}
                className='mt-3 inline-flex text-sm font-medium text-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded'
              >
                {actionLabel(job)} →
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
