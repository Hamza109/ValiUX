'use client';

import { FigmaConnectionStatus } from '@/components/figma/FigmaConnectionStatus';
import { useFigmaConnection } from '@/hooks/useFigmaConnection';

export function FigmaConnectionStatusPanel() {
  const { connection, isLoading, isError, refetch } = useFigmaConnection();

  return (
    <FigmaConnectionStatus
      connection={connection}
      isLoading={isLoading}
      isError={isError}
      onRetry={() => {
        void refetch();
      }}
      variant="panel"
      showConnectLink={false}
    />
  );
}
