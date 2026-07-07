const SCORE_TYPE_CATEGORIES: Record<string, string[]> = {
  overall_ux: [],
  accessibility: ["accessibility", "color"],
  visual_design: [
    "typography",
    "layout",
    "color",
    "spacing",
    "visual_hierarchy",
  ],
  consistency: ["consistency", "components"],
  content: ["content", "content_clarity"],
  heuristic: ["navigation", "forms", "buttons", "interaction", "heuristic"],
};

export function mapScoreTypeToFindingCategories(scoreType: string): string[] {
  return SCORE_TYPE_CATEGORIES[scoreType] ?? [];
}

export function normalizeCategoryKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "_");
}

export function findingMatchesCategories(
  findingCategory: string,
  filterCategories: string[],
): boolean {
  if (filterCategories.length === 0) {
    return true;
  }
  const normalized = normalizeCategoryKey(findingCategory);
  return filterCategories.some(
    (category) =>
      normalized === category ||
      normalized.includes(category) ||
      category.includes(normalized),
  );
}
