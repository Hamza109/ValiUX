import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ValidationJobSummary } from "@ux-validator/shared-types";
import { ValidationJobList } from "@/components/validations/ValidationJobList";

const items: ValidationJobSummary[] = [
  {
    id: "job-1",
    status: "completed",
    figmaFileId: "file-1",
    figmaUrl: "https://www.figma.com/design/abc/Test?node-id=1-2",
    createdAt: "2026-07-06T10:00:00.000Z",
    reportId: "report-1",
  },
  {
    id: "job-2",
    status: "failed",
    figmaFileId: "file-2",
    figmaUrl: "https://www.figma.com/design/def/Test?node-id=2-3",
    createdAt: "2026-07-06T11:00:00.000Z",
  },
];

describe("ValidationJobList", () => {
  it("links completed jobs to reports and failed jobs to job detail", () => {
    render(<ValidationJobList items={items} />);

    expect(
      screen.getAllByRole("link", { name: /view report/i })[0],
    ).toHaveAttribute("href", "/reports/report-1");
    expect(
      screen.getAllByRole("link", { name: /view job/i })[0],
    ).toHaveAttribute("href", "/validations/job-2");
  });
});
