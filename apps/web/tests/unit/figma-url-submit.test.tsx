import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import axios, { AxiosError } from 'axios';
import { DashboardHome } from '@/components/dashboard/DashboardHome';
import {
  FIGMA_ERROR_CODES,
  FIGMA_ERROR_MESSAGES,
  getFigmaErrorMessage,
} from '@/lib/figma-messages';

const mockMutateAsync = vi.fn();

const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { displayName: 'Designer' },
  }),
}));

vi.mock('@/hooks/useFigmaConnection', () => ({
  useFigmaConnection: vi.fn(),
}));

vi.mock('@/hooks/useCreateValidation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/useCreateValidation')>();
  return {
    ...actual,
    useCreateValidation: vi.fn(),
  };
});

vi.mock('@/hooks/useFigmaFrames', () => ({
  useFigmaFrames: vi.fn(),
  getFigmaFramesErrorMessage: vi.fn(() => 'Frames error'),
}));

vi.mock('@/components/dashboard/FigmaStatusCard', () => ({
  FigmaStatusCard: () => <div data-testid="figma-status-card" />,
}));

vi.mock('@/services/figma-frames.service', () => ({
  getFigmaFramePreview: vi.fn().mockResolvedValue({
    previewUrl: 'https://preview.example/frame.png',
  }),
  listFigmaFrames: vi.fn(),
}));

import { useFigmaConnection } from '@/hooks/useFigmaConnection';
import { useCreateValidation } from '@/hooks/useCreateValidation';
import { useFigmaFrames } from '@/hooks/useFigmaFrames';

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <DashboardHome />
    </QueryClientProvider>,
  );
}

describe('DashboardHome figma URL submit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: {
        connected: true,
        status: 'active',
        lastVerifiedAt: '2026-07-05T10:00:00.000Z',
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      connect: vi.fn(),
      isConnecting: false,
      connectError: null,
      disconnect: vi.fn(),
      isDisconnecting: false,
      disconnectError: null,
      refetch: vi.fn(),
    });
    vi.mocked(useCreateValidation).mockReturnValue({
      mutateAsync: mockMutateAsync,
      isPending: false,
    } as never);
    vi.mocked(useFigmaFrames).mockReturnValue({
      data: {
        frames: [
          {
            id: '1:2',
            name: 'Login Screen',
            pageName: 'Mobile',
            previewUrl: 'https://preview.example/1-2.png',
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
    } as never);
  });

  it('navigates to validation job page after successful submit', async () => {
    const jobId = '550e8400-e29b-41d4-a716-446655440000';
    mockMutateAsync.mockResolvedValue({
      jobId,
      status: 'queued',
      figmaFileId: 'abc123',
      figmaNodeId: '1:2',
      pollUrl: `/v1/validations/${jobId}`,
    });

    renderDashboard();

    fireEvent.change(screen.getByLabelText(/figma design url/i), {
      target: {
        value: 'https://www.figma.com/design/abc123/My-Design?node-id=1-2',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /validate design/i }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(`/validations/${jobId}`);
    });
  });

  it('shows INVALID_FIGMA_URL message from API error mapping', async () => {
    mockMutateAsync.mockRejectedValue(
      new AxiosError(
        'Bad Request',
        '400',
        undefined,
        undefined,
        {
          status: 400,
          data: {
            error: {
              code: FIGMA_ERROR_CODES.INVALID_URL,
              message: FIGMA_ERROR_MESSAGES[FIGMA_ERROR_CODES.INVALID_URL],
            },
          },
        } as never,
      ),
    );

    renderDashboard();

    fireEvent.change(screen.getByLabelText(/figma design url/i), {
      target: { value: 'https://example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: /validate design/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(
        FIGMA_ERROR_MESSAGES[FIGMA_ERROR_CODES.INVALID_URL],
      );
    });
  });

  it('opens frame picker for file-only URL without calling createValidation', async () => {
    renderDashboard();

    fireEvent.change(screen.getByLabelText(/figma design url/i), {
      target: { value: 'https://www.figma.com/design/abc123/My-Design' },
    });
    fireEvent.click(screen.getByRole('button', { name: /validate design/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /select a frame to validate/i })).toBeInTheDocument();
    });
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });
});

describe('figma validation message mapping', () => {
  it('maps INVALID_FIGMA_URL and FIGMA_FRAME_REQUIRED codes', () => {
    expect(getFigmaErrorMessage(FIGMA_ERROR_CODES.INVALID_URL)).toMatch(/valid figma/i);
    expect(getFigmaErrorMessage(FIGMA_ERROR_CODES.FRAME_REQUIRED)).toMatch(/node-id/i);
  });
});
