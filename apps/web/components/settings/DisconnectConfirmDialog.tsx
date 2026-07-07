'use client';

import { useEffect, useRef } from 'react';

export interface DisconnectConfirmDialogProps {
  open: boolean;
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DisconnectConfirmDialog({
  open,
  isConfirming = false,
  onConfirm,
  onCancel,
}: DisconnectConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleCancel = () => {
    if (isConfirming) return;
    onCancel();
  };

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const rect = dialog.getBoundingClientRect();
    const isBackdrop =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (isBackdrop) {
      handleCancel();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        handleCancel();
      }}
      onClick={handleBackdropClick}
      className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-0 shadow-xl backdrop:bg-slate-900/50"
      aria-labelledby="disconnect-dialog-title"
      aria-describedby="disconnect-dialog-description"
    >
      <form
        method="dialog"
        className="p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!isConfirming) {
            onConfirm();
          }
        }}
      >
        <h2 id="disconnect-dialog-title" className="text-lg font-semibold text-slate-900">
          Disconnect Figma?
        </h2>
        <p id="disconnect-dialog-description" className="mt-2 text-sm text-slate-600">
          This removes your stored Figma credentials from the platform. You will need to reconnect
          before submitting validations.
        </p>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            onClick={handleCancel}
            disabled={isConfirming}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isConfirming}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isConfirming ? 'Disconnecting…' : 'Confirm disconnect'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
