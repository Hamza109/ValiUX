"use client";

import { useCallback, useState } from "react";
import { mapScoreTypeToFindingCategories } from "@/lib/score-category-mapping";

export function useReportCategoryFilter() {
  const [activeScoreType, setActiveScoreType] = useState<string | null>(null);

  const categoryFilter =
    activeScoreType === null || activeScoreType === "overall_ux"
      ? undefined
      : mapScoreTypeToFindingCategories(activeScoreType);

  const selectScoreType = useCallback((scoreType: string) => {
    setActiveScoreType((current) => (current === scoreType ? null : scoreType));
  }, []);

  const clearFilter = useCallback(() => {
    setActiveScoreType(null);
  }, []);

  return {
    activeScoreType,
    categoryFilter,
    selectScoreType,
    clearFilter,
  };
}
