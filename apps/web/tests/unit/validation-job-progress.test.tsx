import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ValidationJobDetail } from '@ux-validator/shared-types';
import { ValidationJobProgress } from '@/components/validations/ValidationJobProgress';

function runningJob(): ValidationJobDetail {
  return {
    jobId: 'job-1',
    status: 'running',
    startedAt: '2026-07-06T10:00:00.000Z',
    progress: {
      stage: 'rule_validation',
      percentComplete: 63,
    },
  };
}

describe('ValidationJobProgress', () => {
  it('renders running progress with stage label', () => {
    render(<ValidationJobProgress job={runningJob()} />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '63');
    expect(screen.getAllByText(/running ux rules/i).length).toBeGreaterThan(0);
  });

  it('renders completed state with report link', () => {
    const job: ValidationJobDetail = {
      jobId: 'job-2',
      status: 'completed',
      reportId: 'report-1',
      completedAt: '2026-07-06T10:01:00.000Z',
    };
    render(<ValidationJobProgress job={job} />);
    expect(screen.getByRole('link', { name: /view ux report/i })).toHaveAttribute(
      'href',
      '/reports/report-1',
    );
  });

  it('renders failed state with API message and hint', () => {
    const job: ValidationJobDetail = {
      jobId: 'job-3',
      status: 'failed',
      error: {
        code: 'FIGMA_AUTH_FAILED',
        message: 'Figma authentication failed. Reconnect your account in Settings.',
      },
    };
    render(<ValidationJobProgress job={job} />);
    expect(screen.getByText(/figma authentication failed/i)).toBeInTheDocument();
    expect(screen.getAllByText(/settings/i).length).toBeGreaterThan(0);
  });

  it('renders queued state', () => {
    render(
      <ValidationJobProgress
        job={{
          jobId: 'job-4',
          status: 'queued',
        }}
      />,
    );
    expect(screen.getByText(/waiting to start/i)).toBeInTheDocument();
  });
});
