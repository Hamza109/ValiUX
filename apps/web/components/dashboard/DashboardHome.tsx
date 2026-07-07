'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  FigmaUrlParseError,
  parseFigmaUrl,
} from '@ux-validator/figma-connector';
import type { FigmaFrameSummary } from '@ux-validator/shared-types';
import { DashboardStats } from '@/components/dashboard/DashboardStats';
import { FigmaStatusCard } from '@/components/dashboard/FigmaStatusCard';
import { FramePicker } from '@/components/dashboard/FramePicker';
import { QuickActionCard } from '@/components/dashboard/QuickActionCard';
import { RecentValidations } from '@/components/dashboard/RecentValidations';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/hooks/useAuth';
import { useFigmaConnection } from '@/hooks/useFigmaConnection';
import {
  getValidationSubmitErrorMessage,
  useCreateValidation,
} from '@/hooks/useCreateValidation';
import { getFigmaFramesErrorMessage, useFigmaFrames } from '@/hooks/useFigmaFrames';
import {
  getFigmaErrorMessage,
  FIGMA_ERROR_CODES,
  FIGMA_ERROR_MESSAGES,
} from '@/lib/figma-messages';
import { canSubmitValidation } from '@/lib/figma-validation-guard';
import { buildFrameUrl } from '@/lib/figma-url-utils';

export function DashboardHome() {
  const router = useRouter();
  const { user } = useAuth();
  const { connection } = useFigmaConnection();
  const createValidation = useCreateValidation();
  const [figmaUrl, setFigmaUrl] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pickerFileId, setPickerFileId] = useState<string | null>(null);
  const [pickerFileUrl, setPickerFileUrl] = useState<string | null>(null);
  const [selectedFrame, setSelectedFrame] = useState<FigmaFrameSummary | null>(null);

  const framesQuery = useFigmaFrames(pickerFileId);
  const framesErrorMessage = framesQuery.isError
    ? getFigmaFramesErrorMessage(framesQuery.error)
    : null;

  const resetPicker = () => {
    setPickerFileId(null);
    setPickerFileUrl(null);
    setSelectedFrame(null);
  };

  const handleValidate = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    resetPicker();

    if (!figmaUrl.trim()) {
      setSubmitError('Enter a Figma design URL to continue.');
      return;
    }

    if (!canSubmitValidation(connection)) {
      setSubmitError(getFigmaErrorMessage(FIGMA_ERROR_CODES.NOT_CONNECTED));
      return;
    }

    let parsed;
    try {
      parsed = parseFigmaUrl(figmaUrl.trim());
    } catch (error) {
      if (error instanceof FigmaUrlParseError) {
        setSubmitError(FIGMA_ERROR_MESSAGES[FIGMA_ERROR_CODES.INVALID_URL]);
        return;
      }
      throw error;
    }

    if (parsed.nodeId === null) {
      setPickerFileId(parsed.fileId);
      setPickerFileUrl(figmaUrl.trim());
      return;
    }

    try {
      const result = await createValidation.mutateAsync(figmaUrl.trim());
      router.push(`/validations/${result.jobId}`);
    } catch (error) {
      setSubmitError(getValidationSubmitErrorMessage(error));
    }
  };

  const handleConfirmFrame = async () => {
    if (!selectedFrame || !pickerFileUrl) {
      return;
    }

    setSubmitError(null);

    const frameUrl = buildFrameUrl(pickerFileUrl, selectedFrame.id);

    try {
      const result = await createValidation.mutateAsync(frameUrl);
      router.push(`/validations/${result.jobId}`);
    } catch (error) {
      setSubmitError(getValidationSubmitErrorMessage(error));
    }
  };

  const showPicker = pickerFileId !== null;

  return (
    <div className="space-y-6">
      {/* Hero — submit a validation */}
      <section className="relative overflow-hidden rounded-card border border-ink-200/70 bg-surface shadow-card">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-600 via-brand-400 to-brand-600"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand-400/10 blur-3xl"
          aria-hidden
        />
        <div className="relative p-6 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-600">
            Workspace
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Welcome back, <span className="text-brand-700">{user?.displayName ?? 'Designer'}</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-500 sm:text-base">
            Run accessibility, heuristic, and visual design checks on any Figma frame — powered by
            rules and AI review.
          </p>

          <form className="mt-7" onSubmit={handleValidate} noValidate>
            <label htmlFor="figma-url" className="mb-2 block text-sm font-medium text-ink-700">
              Figma design URL
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="figma-url"
                type="url"
                value={figmaUrl}
                onChange={(event) => setFigmaUrl(event.target.value)}
                placeholder="https://www.figma.com/design/…?node-id=1-2"
                className="flex-1 rounded-control border border-ink-200 bg-surface px-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 shadow-inner transition focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-ink-50 disabled:text-ink-400"
                aria-describedby="figma-url-hint"
                disabled={createValidation.isPending || showPicker}
              />
              <Button
                type="submit"
                size="lg"
                isLoading={createValidation.isPending}
                loadingLabel="Submitting…"
                disabled={showPicker}
              >
                Validate design
              </Button>
            </div>
            <p id="figma-url-hint" className="mt-2 text-xs text-ink-400">
              In Figma, select a frame and use{' '}
              <span className="font-medium text-ink-500">Copy link to selection</span> — the URL
              must include node-id. Paste a file URL to pick a frame instead.
            </p>

            {submitError && !showPicker && (
              <Alert tone="error" className="mt-4">
                {submitError}
              </Alert>
            )}
          </form>

          {showPicker && (
            <FramePicker
              frames={framesQuery.data?.frames ?? []}
              isLoading={framesQuery.isLoading}
              errorMessage={framesErrorMessage ?? submitError}
              selectedFrameId={selectedFrame?.id ?? null}
              onSelectFrame={setSelectedFrame}
              onConfirm={handleConfirmFrame}
              onCancel={() => {
                resetPicker();
                setSubmitError(null);
              }}
              isConfirming={createValidation.isPending}
            />
          )}
        </div>
      </section>

      {/* Status + stats row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <FigmaStatusCard />
        <div className="lg:col-span-2">
          <DashboardStats />
        </div>
      </div>

      {/* Recent activity */}
      <RecentValidations />

      {/* Quick actions */}
      <section aria-labelledby="quick-actions-heading">
        <h2
          id="quick-actions-heading"
          className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500"
        >
          Quick actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <QuickActionCard
            href="/validations"
            title="Validation history"
            description="Track design checks, pipeline progress, and past results."
            accent="violet"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-brand-600" aria-hidden>
                <path
                  d="M9 12.5 11 14.5 15 10.5M7.2 4.5h9.6c1.12 0 1.68 0 2.108.218a2 2 0 0 1 .874.874C20 6.02 20 6.58 20 7.7v8.6c0 1.12 0 1.68-.218 2.108a2 2 0 0 1-.874.874C18.48 19 17.92 19 16.8 19H7.2c-1.12 0-1.68 0-2.108-.218a2 2 0 0 1-.874-.874C4 17.98 4 17.42 4 16.3V7.7c0-1.12 0-1.68.218-2.108a2 2 0 0 1 .874-.874C5.52 4.5 6.08 4.5 7.2 4.5Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
          <QuickActionCard
            href="/validations"
            title="Reports"
            description="Open completed validations to review scores and findings."
            accent="sky"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-sky-600" aria-hidden>
                <path
                  d="M7 4.5h10M7 9h10M7 13.5h6M6.2 19.5h11.6c1.12 0 1.68 0 2.108-.218a2 2 0 0 0 .874-.874c.218-.428.218-.988.218-2.108V7.7c0-1.12 0-1.68-.218-2.108a2 2 0 0 0-.874-.874C18.48 4.5 17.92 4.5 16.8 4.5H7.2c-1.12 0-1.68 0-2.108.218a2 2 0 0 0-.874.874C4 6.02 4 6.58 4 7.7v8.6c0 1.12 0 1.68.218 2.108a2 2 0 0 0 .874.874c.428.218.988.218 2.108.218Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            }
          />
          <QuickActionCard
            href="/settings"
            title="Settings"
            description="Manage your Figma token, account preferences, and integrations."
            accent="rose"
            icon={
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5 text-rose-600" aria-hidden>
                <path
                  d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            }
          />
        </div>
      </section>
    </div>
  );
}
