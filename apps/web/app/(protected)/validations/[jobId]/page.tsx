'use client';

import { useParams } from 'next/navigation';
import { PageHeader } from '@/components/layout/PageHeader';
import { ProtectedPlaceholder } from '@/components/layout/ProtectedPlaceholder';
import { ValidationJobProgress } from '@/components/validations/ValidationJobProgress';
import { useValidationJob } from '@/hooks/useValidationJob';
import { ACCESS_DENIED_MESSAGE } from '@/lib/auth-messages';
import { isForbiddenError } from '@/services/api';

export default function ValidationJobPage() {
  const params = useParams();
  const jobId = typeof params.jobId === 'string' ? params.jobId : '';
  const { data, isLoading, error, isFetching } = useValidationJob(jobId);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Validation job" title="Loading…" />
        <ProtectedPlaceholder title="Loading" description="Fetching job details…" />
      </div>
    );
  }

  if (isForbiddenError(error)) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Validation job" title="Access denied" />
        <ProtectedPlaceholder description={ACCESS_DENIED_MESSAGE} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Validation job" title="Job not found" />
        <ProtectedPlaceholder description="This validation job could not be loaded." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Validation job"
        title="Validation progress"
        description="Track pipeline stages while your design is analyzed."
      />
      <ValidationJobProgress job={data} isFetching={isFetching} />
    </div>
  );
}
