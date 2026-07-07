'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { FigmaFrameSummary } from '@ux-validator/shared-types';

export interface FramePickerProps {
  frames: FigmaFrameSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  selectedFrameId: string | null;
  onSelectFrame: (frame: FigmaFrameSummary) => void;
  onConfirm: () => void;
  onCancel: () => void;
  isConfirming: boolean;
}

export function FramePicker({
  frames,
  isLoading,
  errorMessage,
  selectedFrameId,
  onSelectFrame,
  onConfirm,
  onCancel,
  isConfirming,
}: FramePickerProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>, frame: FigmaFrameSummary, index: number) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        event.preventDefault();
        const next = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-frame-option]')[index + 1];
        next?.focus();
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-frame-option]')[index - 1];
        prev?.focus();
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onSelectFrame(frame);
      }
    },
    [onSelectFrame],
  );

  useEffect(() => {
    if (!isLoading && frames.length > 0 && !selectedFrameId) {
      const first = listRef.current?.querySelector<HTMLButtonElement>('[data-frame-option]');
      first?.focus();
    }
  }, [isLoading, frames.length, selectedFrameId]);

  if (isLoading) {
    return (
      <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading frames">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="flex animate-pulse gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <div className="h-20 w-28 rounded-lg bg-slate-200" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-1/3 rounded bg-slate-200" />
              <div className="h-3 w-1/4 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-violet-200/80 bg-violet-50/40 p-4 sm:p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-900">Select a frame to validate</h2>
        <p className="mt-1 text-xs text-slate-600">
          Choose the screen you want to check. Previews are for confirmation only.
        </p>
      </div>

      {errorMessage && (
        <p className="mb-4 text-sm text-red-600" role="alert" aria-live="assertive">
          {errorMessage}
        </p>
      )}

      <div
        ref={listRef}
        className="max-h-80 space-y-2 overflow-y-auto pr-1"
        role="listbox"
        aria-label="Available frames"
        aria-activedescendant={selectedFrameId ? `frame-option-${selectedFrameId}` : undefined}
      >
        {frames.map((frame, index) => {
          const isSelected = selectedFrameId === frame.id;
          return (
            <button
              key={frame.id}
              type="button"
              id={`frame-option-${frame.id}`}
              data-frame-option
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelectFrame(frame)}
              onKeyDown={(event) => handleKeyDown(event, frame, index)}
              className={`flex w-full gap-4 rounded-xl border p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-violet-400 ${
                isSelected
                  ? 'border-violet-500 bg-white shadow-sm ring-1 ring-violet-200'
                  : 'border-slate-200 bg-white hover:border-violet-300'
              }`}
            >
              <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                {frame.previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={frame.previewUrl}
                    alt={frame.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="px-2 text-center text-xs text-slate-500">Preview unavailable</span>
                )}
              </div>
              <div className="min-w-0 flex-1 py-1">
                <p className="truncate text-sm font-semibold text-slate-900">{frame.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{frame.pageName}</p>
                {!frame.previewUrl && (
                  <p className="mt-2 text-xs text-amber-700">Preview unavailable</p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={isConfirming}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!selectedFrameId || isConfirming}
          className="rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isConfirming ? 'Submitting…' : 'Confirm selection'}
        </button>
      </div>
    </div>
  );
}
