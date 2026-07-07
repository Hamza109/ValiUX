import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DisconnectConfirmDialog } from '@/components/settings/DisconnectConfirmDialog';
import { FigmaConnectionForm } from '@/components/settings/FigmaConnectionForm';
import { FigmaConnectionStatus } from '@/components/figma/FigmaConnectionStatus';
import {
  DISCONNECT_SUCCESS_MESSAGE,
  STATUS_EXPIRED_BODY,
  STATUS_EXPIRED_TITLE,
  STATUS_REVOKED_BODY,
  STATUS_REVOKED_TITLE,
} from '@/lib/figma-status-messages';
import {
  FIGMA_ERROR_CODES,
  FIGMA_NOT_CONNECTED_MESSAGE,
  getFigmaErrorMessage,
} from '@/lib/figma-messages';
import { canSubmitValidation } from '@/lib/figma-validation-guard';

vi.mock('next/link', () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const mockConnect = vi.fn();
const mockDisconnect = vi.fn();

vi.mock('@/hooks/useFigmaConnection', () => ({
  useFigmaConnection: vi.fn(),
}));

import { useFigmaConnection } from '@/hooks/useFigmaConnection';

function renderForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <FigmaConnectionForm />
    </QueryClientProvider>,
  );
}

describe('DisconnectConfirmDialog', () => {
  it('cancel does not call onConfirm', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <DisconnectConfirmDialog open onConfirm={onConfirm} onCancel={onCancel} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe('FigmaConnectionForm disconnect flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockDisconnect.mockReset();
  });

  it('shows success message after mocked disconnect resolves', async () => {
    mockDisconnect.mockResolvedValue(undefined);

    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: {
        connected: true,
        status: 'active',
        lastVerifiedAt: '2026-07-04T10:00:00.000Z',
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      connect: mockConnect,
      isConnecting: false,
      connectError: null,
      disconnect: mockDisconnect,
      isDisconnecting: false,
      disconnectError: null,
      refetch: vi.fn(),
    });

    renderForm();
    fireEvent.click(screen.getByRole('button', { name: /^disconnect$/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirm disconnect/i }));

    await waitFor(() => {
      expect(mockDisconnect).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByText(DISCONNECT_SUCCESS_MESSAGE)).toBeInTheDocument();
  });

  it('disconnect error preserves connected state and shows disconnectError', () => {
    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: {
        connected: true,
        status: 'active',
        lastVerifiedAt: '2026-07-04T10:00:00.000Z',
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      connect: mockConnect,
      isConnecting: false,
      connectError: null,
      disconnect: mockDisconnect,
      isDisconnecting: false,
      disconnectError: 'Unable to disconnect. Please try again.',
      refetch: vi.fn(),
    });

    renderForm();
    expect(screen.getByRole('button', { name: /^disconnect$/i })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/unable to disconnect/i);
  });
});

describe('canSubmitValidation', () => {
  it('returns false when connected is false', () => {
    expect(
      canSubmitValidation({ connected: false, status: null, lastVerifiedAt: null }),
    ).toBe(false);
    expect(canSubmitValidation(undefined)).toBe(false);
  });

  it('returns true when connected is true', () => {
    expect(
      canSubmitValidation({
        connected: true,
        status: 'active',
        lastVerifiedAt: '2026-07-04T10:00:00.000Z',
      }),
    ).toBe(true);
  });
});

describe('getFigmaErrorMessage', () => {
  it('returns expected copy for FIGMA_NOT_CONNECTED', () => {
    expect(getFigmaErrorMessage(FIGMA_ERROR_CODES.NOT_CONNECTED)).toBe(
      FIGMA_NOT_CONNECTED_MESSAGE,
    );
  });
});

describe('FigmaConnectionStatus non-active copy', () => {
  it('renders expired variant with distinct copy', () => {
    render(
      <FigmaConnectionStatus
        connection={{ connected: false, status: 'expired', lastVerifiedAt: null }}
        variant="card"
      />,
    );

    expect(screen.getByText(STATUS_EXPIRED_TITLE)).toBeInTheDocument();
    expect(screen.getByText(STATUS_EXPIRED_BODY)).toBeInTheDocument();
  });

  it('renders revoked variant with distinct copy', () => {
    render(
      <FigmaConnectionStatus
        connection={{ connected: false, status: 'revoked', lastVerifiedAt: null }}
        variant="panel"
      />,
    );

    expect(screen.getByText(STATUS_REVOKED_TITLE)).toBeInTheDocument();
    expect(screen.getByText(STATUS_REVOKED_BODY)).toBeInTheDocument();
  });
});
