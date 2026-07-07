import { describe, it, expect, vi, beforeEach } from "vitest";
import { getReport, exportReportPdf } from "@/services/report.service";
import { createReportDetailFixture } from "../fixtures/report-detail.fixture";

vi.mock("@/services/api", () => ({
  api: {
    get: vi.fn(),
  },
  unwrap: (response: { data: { data: unknown } }) => response.data.data,
}));

import { api } from "@/services/api";

describe("report.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getReport returns typed report detail", async () => {
    const fixture = createReportDetailFixture();
    vi.mocked(api.get).mockResolvedValue({ data: { data: fixture } });

    await expect(getReport("report-1")).resolves.toEqual(fixture);
    expect(api.get).toHaveBeenCalledWith("/reports/report-1");
  });

  it("exportReportPdf rejects JSON error payloads", async () => {
    const payload = JSON.stringify({
      error: { message: "PDF export failed." },
    });
    const jsonBlob = {
      type: "application/json",
      arrayBuffer: async () => new TextEncoder().encode(payload).buffer,
      slice: () => jsonBlob,
    } as unknown as Blob;
    vi.mocked(api.get).mockResolvedValue({ data: jsonBlob });

    await expect(exportReportPdf("report-1")).rejects.toThrow(
      /pdf export failed/i,
    );
  });

  it("exportReportPdf rejects non-pdf binary payloads", async () => {
    const bytes = new TextEncoder().encode("not-a-pdf");
    const invalidBlob = {
      type: "application/octet-stream",
      arrayBuffer: async () => bytes.buffer,
      slice: (start: number, end: number) => ({
        arrayBuffer: async () => bytes.slice(start, end).buffer,
      }),
    } as unknown as Blob;
    vi.mocked(api.get).mockResolvedValue({ data: invalidBlob });

    await expect(exportReportPdf("report-1")).rejects.toThrow(/invalid file/i);
  });
});
