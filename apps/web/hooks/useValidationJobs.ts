"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { listValidationJobs } from "@/services/validation.service";

export function useValidationJobs(page = 1, limit = 20) {
  return useQuery({
    queryKey: ["validation", "list", page, limit],
    queryFn: () => listValidationJobs({ page, limit }),
  });
}

export function useValidationJobsPaginated() {
  const [page, setPage] = useState(1);
  const limit = 20;
  const query = useValidationJobs(page, limit);

  return {
    ...query,
    page,
    limit,
    setPage,
    totalPages: query.data
      ? Math.max(1, Math.ceil(query.data.total / limit))
      : 1,
  };
}
