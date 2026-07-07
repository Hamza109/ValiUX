'use client';

import { FormEvent, useState } from 'react';
import { useFigmaConnection } from '@/hooks/useFigmaConnection';
import { DisconnectConfirmDialog } from '@/components/settings/DisconnectConfirmDialog';
import { DISCONNECT_SUCCESS_MESSAGE } from '@/lib/figma-status-messages';

export function FigmaConnectionForm() {
  const {
    connection,
    isLoading,
    connect,
    isConnecting,
    connectError,
    disconnect,
    isDisconnecting,
    disconnectError,
  } = useFigmaConnection();
  const [token, setToken] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [disconnectSuccess, setDisconnectSuccess] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token.trim()) return;
    try {
      await connect(token.trim());
      setToken('');
      setDisconnectSuccess(false);
    } catch {
      // Error surfaced via connectError
    }
  };

  const handleDisconnectClick = () => {
    setDisconnectSuccess(false);
    setIsDialogOpen(true);
  };

  const handleDisconnectCancel = () => {
    setIsDialogOpen(false);
  };

  const handleDisconnectConfirm = async () => {
    try {
      await disconnect();
      setIsDialogOpen(false);
      setDisconnectSuccess(true);
    } catch {
      setIsDialogOpen(false);
      // Error surfaced via disconnectError
    }
  };

  if (isLoading) {
    return (
      <p className="text-sm text-slate-600" aria-live="polite">
        Loading Figma connection…
      </p>
    );
  }

  const isConnected = connection?.connected === true;

  return (
    <>
      <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Figma connection</h2>
          <p className="mt-1 text-sm text-slate-600">
            Connect your Figma personal access token to enable design validation.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate aria-busy={isConnecting}>
          <div>
            <label htmlFor="figma-pat" className="mb-1 block text-sm font-medium text-slate-700">
              Personal access token
            </label>
            <input
              id="figma-pat"
              name="personalAccessToken"
              type="password"
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              placeholder={isConnected ? 'Enter a new token to update' : 'figd_…'}
              disabled={isConnecting || isDisconnecting}
            />
          </div>

          {disconnectSuccess && (
            <p className="text-sm text-emerald-700" role="status" aria-live="polite">
              {DISCONNECT_SUCCESS_MESSAGE}
            </p>
          )}

          {(connectError || disconnectError) && (
            <p className="text-sm text-red-600" role="alert">
              {connectError ?? disconnectError}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={isConnecting || isDisconnecting || !token.trim()}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isConnecting ? 'Verifying…' : isConnected ? 'Update connection' : 'Connect'}
            </button>

            {isConnected && (
              <button
                type="button"
                onClick={handleDisconnectClick}
                disabled={isConnecting || isDisconnecting}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Disconnect
              </button>
            )}
          </div>
        </form>
      </section>

      <DisconnectConfirmDialog
        open={isDialogOpen}
        isConfirming={isDisconnecting}
        onConfirm={handleDisconnectConfirm}
        onCancel={handleDisconnectCancel}
      />
    </>
  );
}
