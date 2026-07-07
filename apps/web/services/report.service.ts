import type { ReportDetail } from "@ux-validator/shared-types";
import { api, getErrorMessage, unwrap } from "./api";

export async function getReport(reportId: string): Promise<ReportDetail> {
  const response = await api.get(`/reports/${reportId}`);
  return unwrap(response);
}

export async function exportReportPdf(reportId: string): Promise<Blob> {
  const response = await api.get(`/reports/${reportId}/export`, {
    responseType: "blob",
    timeout: 60_000,
  });

  const blob = response.data as Blob;

  if (blob.type.includes("application/json")) {
    const text = new TextDecoder().decode(await blob.arrayBuffer());
    const parsed = JSON.parse(text) as { error?: { message?: string } };
    throw new Error(parsed.error?.message ?? "PDF export failed.");
  }

  const header = new TextDecoder().decode(await blob.slice(0, 4).arrayBuffer());
  if (!header.startsWith("%PDF")) {
    throw new Error("PDF export returned an invalid file. Please try again.");
  }

  return blob;
}

export { getErrorMessage };
