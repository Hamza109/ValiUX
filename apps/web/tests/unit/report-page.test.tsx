import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { createReportDetailFixture } from "../fixtures/report-detail.fixture";
import { ReportPage } from "@/components/reports/ReportPage";

vi.mock("@/components/reports/ReportExportButton", () => ({
  ReportExportButton: () => <button type='button'>Export PDF</button>,
}));

describe("ReportPage", () => {
  it("renders all primary report sections", () => {
    render(<ReportPage report={createReportDetailFixture()} />);

    expect(
      screen.getByRole("heading", { name: /ux validation results/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /executive summary/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^ux scores$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /category score breakdown/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /detected issues/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /strengths/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /improvement areas/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /recommendations/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /component analysis/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /validation summary/i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/body text too small/i).length).toBeGreaterThan(
      0,
    );
  });
});
