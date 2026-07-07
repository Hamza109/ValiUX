'use client';

import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProtectedPlaceholder } from '@/components/layout/ProtectedPlaceholder';
import { ReportPage } from '@/components/reports/ReportPage';
import { ReportSkeleton } from '@/components/reports/ReportSkeleton';
import { useReport } from '@/hooks/useReport';
import { ACCESS_DENIED_MESSAGE } from '@/lib/auth-messages';
import { getErrorMessage } from '@/services/report.service';
import { isForbiddenError } from '@/services/api';

export default function ReportRoutePage() {
  const params = useParams();
  const reportId = typeof params.reportId === 'string' ? params.reportId : '';
  const { data, isLoading, error } = useReport(reportId);

  if (isLoading) {
    return <ReportSkeleton />;
  }

  if (isForbiddenError(error)) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Report" title="Access denied" />
        <ProtectedPlaceholder description={ACCESS_DENIED_MESSAGE} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Report" title="Unable to load report" />
        <ProtectedPlaceholder
          title="Report unavailable"
          description={getErrorMessage(error, 'This report could not be loaded.')}
        />
      </div>
    );
  }

  return <ReportPage report={data} />;
}
