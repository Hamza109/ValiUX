import { describe, it, expect } from "vitest";
import {
  findingMatchesCategories,
  mapScoreTypeToFindingCategories,
} from "@/lib/score-category-mapping";

describe("score-category-mapping", () => {
  it("returns categories for all six score types", () => {
    expect(mapScoreTypeToFindingCategories("overall_ux")).toEqual([]);
    expect(
      mapScoreTypeToFindingCategories("accessibility").length,
    ).toBeGreaterThan(0);
    expect(
      mapScoreTypeToFindingCategories("visual_design").length,
    ).toBeGreaterThan(0);
    expect(
      mapScoreTypeToFindingCategories("consistency").length,
    ).toBeGreaterThan(0);
    expect(mapScoreTypeToFindingCategories("content").length).toBeGreaterThan(
      0,
    );
    expect(mapScoreTypeToFindingCategories("heuristic").length).toBeGreaterThan(
      0,
    );
  });

  it("matches finding categories case-insensitively", () => {
    const categories = mapScoreTypeToFindingCategories("accessibility");
    expect(findingMatchesCategories("Accessibility", categories)).toBe(true);
    expect(findingMatchesCategories("layout", categories)).toBe(false);
  });
});
