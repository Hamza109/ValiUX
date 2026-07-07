"use client";

import { useState } from "react";
import { exportReportPdf, getErrorMessage } from "@/services/report.service";
import { Button } from "@/components/ui/Button";

interface ReportExportButtonProps {
  reportId: string;
}

export function ReportExportButton({ reportId }: ReportExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExport() {
    setIsExporting(true);
    setError(null);
    try {
      const blob = await exportReportPdf(reportId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `ux-report-${reportId}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(
        getErrorMessage(exportError, "PDF export failed. Please try again."),
      );
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className='flex flex-col items-end gap-2'>
      <Button
        variant="secondary"
        onClick={() => void handleExport()}
        isLoading={isExporting}
        loadingLabel="Generating PDF…"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden>
          <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Export PDF
      </Button>
      {error ? (
        <p role='alert' className='max-w-xs text-right text-xs text-rose-600'>
          {error}
        </p>
      ) : null}
    </div>
  );
}
