import { PageHeader } from '@/components/layout/PageHeader';
import { FigmaConnectionForm } from '@/components/settings/FigmaConnectionForm';
import { FigmaConnectionStatusPanel } from '@/components/settings/FigmaConnectionStatusPanel';

export function SettingsContent() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your account, integrations, and platform preferences."
      />
      <FigmaConnectionStatusPanel />
      <FigmaConnectionForm />
    </div>
  );
}
