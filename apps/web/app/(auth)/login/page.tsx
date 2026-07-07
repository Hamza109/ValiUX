import { Suspense } from 'react';
import LoginPageContent from './LoginPageContent';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p className="text-slate-600">Loading…</p>
        </div>
      }
    >
      <LoginPageContent />
    </Suspense>
  );
}
