import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { FigmaConnectionForm } from '@/components/settings/FigmaConnectionForm';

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

describe('useFigmaConnection integration via FigmaConnectionForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConnect.mockReset();
    mockDisconnect.mockReset();
  });

  it('shows loading state', () => {
    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: undefined,
      isLoading: true,
      isFetching: false,
      connect: mockConnect,
      isConnecting: false,
      connectError: null,
      disconnect: mockDisconnect,
      isDisconnecting: false,
      disconnectError: null,
      refetch: vi.fn(),
    });

    renderForm();
    expect(screen.getByText(/loading figma connection/i)).toBeInTheDocument();
  });

  it('shows connected state after success', () => {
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
    expect(screen.getByRole('button', { name: /disconnect/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /update connection/i })).toBeInTheDocument();
  });

  it('shows connect error', () => {
    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: { connected: false, status: null, lastVerifiedAt: null },
      isLoading: false,
      isFetching: false,
      connect: mockConnect,
      isConnecting: false,
      connectError: 'Your Figma token could not be verified.',
      disconnect: mockDisconnect,
      isDisconnecting: false,
      disconnectError: null,
      refetch: vi.fn(),
    });

    renderForm();
    expect(screen.getByRole('alert')).toHaveTextContent(/could not be verified/i);
  });

  it('submits PAT via connect mutation', async () => {
    mockConnect.mockResolvedValue({
      connected: true,
      status: 'active',
      lastVerifiedAt: '2026-07-04T10:00:00.000Z',
    });

    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: { connected: false, status: null, lastVerifiedAt: null },
      isLoading: false,
      isFetching: false,
      connect: mockConnect,
      isConnecting: false,
      connectError: null,
      disconnect: mockDisconnect,
      isDisconnecting: false,
      disconnectError: null,
      refetch: vi.fn(),
    });

    renderForm();
    fireEvent.change(screen.getByLabelText(/personal access token/i), {
      target: { value: 'figd_valid_test' },
    });
    fireEvent.click(screen.getByRole('button', { name: /connect/i }));

    await waitFor(() => {
      expect(mockConnect).toHaveBeenCalledWith('figd_valid_test');
    });
  });
});
