'use client';

import Link from 'next/link';
import type { FigmaConnectionData } from '@ux-validator/shared-types';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  CARD_EYEBROW,
  PANEL_EYEBROW,
  STATUS_ACTIVE_TITLE,
  STATUS_DISCONNECTED_CTA,
  STATUS_ERROR,
  STATUS_ERROR_RETRY,
  STATUS_LOADING,
  VALIDATIONS_CONNECTED_TITLE,
  VALIDATIONS_DISCONNECTED_HEADING,
  VALIDATIONS_DISCONNECTED_BODY,
  formatActiveSubtitle,
  formatValidationsConnectedSubtitle,
  getDisconnectedStatusCopy,
} from '@/lib/figma-status-messages';

export type FigmaConnectionStatusVariant = 'card' | 'panel' | 'banner';

export interface FigmaConnectionStatusProps {
  connection?: FigmaConnectionData;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  variant?: FigmaConnectionStatusVariant;
  showConnectLink?: boolean;
}

function isConnected(connection?: FigmaConnectionData): boolean {
  return connection?.connected === true && connection?.status === 'active';
}

export function FigmaConnectionStatus({
  connection,
  isLoading = false,
  isError = false,
  onRetry,
  variant = 'card',
  showConnectLink = true,
}: FigmaConnectionStatusProps) {
  if (isLoading) {
    return (
      <div className={loadingClassName(variant)} role="status" aria-live="polite">
        <p className="text-sm text-ink-500">{STATUS_LOADING}</p>
        <div className="mt-3 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={errorClassName(variant)} role="alert">
        <p className="text-sm font-semibold text-rose-900">{STATUS_ERROR}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 rounded-control border border-rose-200 bg-surface px-3 py-1.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            {STATUS_ERROR_RETRY}
          </button>
        )}
      </div>
    );
  }

  const connected = isConnected(connection);
  const disconnectedCopy = getDisconnectedStatusCopy(connection?.status);

  if (variant === 'banner') {
    if (connected) {
      return (
        <div
          className="rounded-control border border-emerald-200 bg-emerald-50/70 px-4 py-3 sm:px-5"
          role="status"
          aria-live="polite"
        >
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-emerald-900">{VALIDATIONS_CONNECTED_TITLE}</p>
            {connection?.lastVerifiedAt && (
              <p className="text-sm text-emerald-800">
                {formatValidationsConnectedSubtitle(connection.lastVerifiedAt)}
              </p>
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        className="rounded-control border border-amber-200 bg-amber-50/70 px-4 py-4 sm:px-5"
        role="status"
        aria-live="polite"
      >
        <p className="text-sm font-semibold text-amber-900">{VALIDATIONS_DISCONNECTED_HEADING}</p>
        <p className="mt-1 text-sm text-amber-800">
          {connection?.status === 'expired' || connection?.status === 'revoked'
            ? disconnectedCopy.body
            : VALIDATIONS_DISCONNECTED_BODY}
        </p>
        {showConnectLink && (
          <Link
            href="/settings"
            className="mt-3 inline-flex text-sm font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            {STATUS_DISCONNECTED_CTA} →
          </Link>
        )}
      </div>
    );
  }

  if (variant === 'panel') {
    if (connected) {
      return (
        <section
          className="rounded-card border border-emerald-200 bg-emerald-50/60 p-5 shadow-card"
          role="status"
          aria-live="polite"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500">
            {PANEL_EYEBROW}
          </p>
          <p className="mt-1 text-lg font-semibold text-emerald-900">{STATUS_ACTIVE_TITLE}</p>
          {connection?.lastVerifiedAt && (
            <p className="mt-1 text-sm text-emerald-800">
              {formatActiveSubtitle(connection.lastVerifiedAt)}
            </p>
          )}
        </section>
      );
    }

    return (
      <section
        className="rounded-card border border-amber-200 bg-amber-50/60 p-5 shadow-card"
        role="status"
        aria-live="polite"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500">
          {PANEL_EYEBROW}
        </p>
        <p className="mt-1 text-lg font-semibold text-amber-900">{disconnectedCopy.title}</p>
        <p className="mt-1 text-sm text-amber-800">{disconnectedCopy.body}</p>
        {showConnectLink && (
          <Link
            href="/settings"
            className="mt-4 inline-flex text-sm font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
          >
            {STATUS_DISCONNECTED_CTA} →
          </Link>
        )}
      </section>
    );
  }

  // card variant (dashboard)
  return (
    <div
      className={`rounded-card border p-5 shadow-card transition ${
        connected ? 'border-emerald-200 bg-emerald-50/50' : 'border-amber-200 bg-amber-50/50'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-500">
            {CARD_EYEBROW}
          </p>
          <p className="mt-1 text-lg font-semibold text-ink-900">
            {connected ? STATUS_ACTIVE_TITLE : disconnectedCopy.title}
          </p>
          {connected && connection?.lastVerifiedAt ? (
            <p className="mt-1 text-sm text-ink-600">
              {formatActiveSubtitle(connection.lastVerifiedAt)}
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-600">{disconnectedCopy.body}</p>
          )}
        </div>
        <span
          className={`inline-flex h-2.5 w-2.5 shrink-0 rounded-full ${
            connected ? 'bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.8)]' : 'bg-amber-400'
          }`}
          aria-hidden
        />
      </div>
      {!connected && showConnectLink && (
        <Link
          href="/settings"
          className="mt-4 inline-flex text-sm font-medium text-brand-700 hover:text-brand-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 rounded"
        >
          {STATUS_DISCONNECTED_CTA} →
        </Link>
      )}
    </div>
  );
}

function loadingClassName(variant: FigmaConnectionStatusVariant): string {
  if (variant === 'banner') {
    return 'rounded-control border border-ink-200/70 bg-surface px-4 py-3 sm:px-5';
  }
  if (variant === 'panel') {
    return 'rounded-card border border-ink-200/70 bg-surface p-5 shadow-card';
  }
  return 'rounded-card border border-ink-200/70 bg-surface p-5 shadow-card';
}

function errorClassName(variant: FigmaConnectionStatusVariant): string {
  if (variant === 'banner') {
    return 'rounded-control border border-rose-200 bg-rose-50 px-4 py-4 sm:px-5';
  }
  if (variant === 'panel') {
    return 'rounded-card border border-rose-200 bg-rose-50 p-5 shadow-card';
  }
  return 'rounded-card border border-rose-200 bg-rose-50 p-5 shadow-card';
}
