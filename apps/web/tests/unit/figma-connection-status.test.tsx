import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FigmaConnectionStatus } from '@/components/figma/FigmaConnectionStatus';
import { ValidationsFigmaStatus } from '@/components/validations/ValidationsFigmaStatus';
import {
  STATUS_DISCONNECTED_BODY,
  STATUS_DISCONNECTED_CTA,
  STATUS_DISCONNECTED_TITLE,
  STATUS_LOADING,
  STATUS_ACTIVE_TITLE,
  VALIDATIONS_DISCONNECTED_HEADING,
  formatFigmaVerifiedAt,
} from '@/lib/figma-status-messages';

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

const activeConnection = {
  connected: true,
  status: 'active' as const,
  lastVerifiedAt: '2026-07-03T09:00:00.000Z',
};

const disconnectedConnection = {
  connected: false,
  status: null,
  lastVerifiedAt: null,
};

describe('formatFigmaVerifiedAt', () => {
  it('formats ISO timestamps with locale string', () => {
    const formatted = formatFigmaVerifiedAt('2026-07-03T09:00:00.000Z');
    expect(formatted).toBe(new Date('2026-07-03T09:00:00.000Z').toLocaleString());
  });

  it('returns empty string for nullish values', () => {
    expect(formatFigmaVerifiedAt(null)).toBe('');
    expect(formatFigmaVerifiedAt(undefined)).toBe('');
  });
});

describe('FigmaConnectionStatus', () => {
  it('renders connected state with title and formatted timestamp', () => {
    render(
      <FigmaConnectionStatus connection={activeConnection} variant="card" />,
    );

    expect(screen.getByText(STATUS_ACTIVE_TITLE)).toBeInTheDocument();
    expect(screen.getByText(/last verified:/i)).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(formatFigmaVerifiedAt(activeConnection.lastVerifiedAt), 'i')),
    ).toBeInTheDocument();
  });

  it('renders disconnected state with GR-013 guidance and Settings link', () => {
    render(
      <FigmaConnectionStatus connection={disconnectedConnection} variant="card" />,
    );

    expect(screen.getByText(STATUS_DISCONNECTED_TITLE)).toBeInTheDocument();
    expect(screen.getByText(STATUS_DISCONNECTED_BODY)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: new RegExp(STATUS_DISCONNECTED_CTA, 'i') });
    expect(link).toHaveAttribute('href', '/settings');
  });

  it('renders loading state with aria-live polite message', () => {
    render(<FigmaConnectionStatus isLoading variant="card" />);

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText(STATUS_LOADING)).toBeInTheDocument();
  });

  it('renders error state with retry control when onRetry provided', () => {
    const onRetry = vi.fn();
    render(<FigmaConnectionStatus isError onRetry={onRetry} variant="card" />);

    expect(screen.getByRole('alert')).toBeInTheDocument();
    const retry = screen.getByRole('button', { name: /try again/i });
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('renders validations banner disconnected copy', () => {
    render(
      <FigmaConnectionStatus connection={disconnectedConnection} variant="banner" />,
    );

    expect(screen.getByText(VALIDATIONS_DISCONNECTED_HEADING)).toBeInTheDocument();
    expect(screen.getByText(/need an active figma connection/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: new RegExp(STATUS_DISCONNECTED_CTA, 'i') })).toHaveAttribute(
      'href',
      '/settings',
    );
  });

  it('does not render PAT strings even when extra fields are passed', () => {
    const connectionWithSecret = {
      ...activeConnection,
      personalAccessToken: 'figd_test_token',
    } as typeof activeConnection & { personalAccessToken: string };

    const { container } = render(
      <FigmaConnectionStatus connection={connectionWithSecret} variant="card" />,
    );

    expect(container.textContent).not.toContain('figd_test_token');
  });

  it('does not output personalAccessToken key in HTML', () => {
    const { container } = render(
      <FigmaConnectionStatus connection={activeConnection} variant="panel" />,
    );

    expect(container.innerHTML).not.toContain('personalAccessToken');
  });

  it('renders panel disconnected guidance distinct from form copy', () => {
    render(
      <FigmaConnectionStatus
        connection={disconnectedConnection}
        variant="panel"
        showConnectLink={false}
      />,
    );

    expect(screen.getByText(STATUS_DISCONNECTED_TITLE)).toBeInTheDocument();
    expect(screen.getByText(STATUS_DISCONNECTED_BODY)).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});

vi.mock('@/hooks/useFigmaConnection', () => ({
  useFigmaConnection: vi.fn(),
}));

import { useFigmaConnection } from '@/hooks/useFigmaConnection';

describe('ValidationsFigmaStatus', () => {
  it('shows disconnected banner via hook integration', () => {
    vi.mocked(useFigmaConnection).mockReturnValue({
      connection: disconnectedConnection,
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

    render(<ValidationsFigmaStatus />);
    expect(screen.getByText(VALIDATIONS_DISCONNECTED_HEADING)).toBeInTheDocument();
  });
});
