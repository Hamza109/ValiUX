import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useValidationJobsPaginated } from "@/hooks/useValidationJobs";

vi.mock("@/services/validation.service", () => ({
  listValidationJobs: vi.fn(),
}));

import { listValidationJobs } from "@/services/validation.service";

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useValidationJobsPaginated", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads validation history", async () => {
    vi.mocked(listValidationJobs).mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
    });

    const { result } = renderHook(() => useValidationJobsPaginated(), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(listValidationJobs).toHaveBeenCalledWith({ page: 1, limit: 20 });
  });
});
