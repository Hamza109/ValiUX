import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { createReportDetailFixture } from "../fixtures/report-detail.fixture";
import { ReportScoreBreakdown } from "@/components/reports/ReportScoreBreakdown";

describe("ReportScoreBreakdown", () => {
  it("calls onSelectScoreType when a category is clicked", () => {
    const onSelect = vi.fn();
    render(
      <ReportScoreBreakdown
        scores={createReportDetailFixture().scores}
        activeScoreType={null}
        onSelectScoreType={onSelect}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /accessibility/i }));
    expect(onSelect).toHaveBeenCalledWith("accessibility");
  });
});
