'use client';

import { useAuth } from '@/hooks/useAuth';
import { FormEvent, useState } from 'react';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';

const loginSchema = z.object({
  email: z.string().email('A valid email address is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export function LoginForm() {
  const { login, isPending, error, resetError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetError();
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        if (issue.path[0]) errors[String(issue.path[0])] = issue.message;
      });
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    await login(parsed.data.email, parsed.data.password);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink-900">
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`w-full rounded-control border px-3 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-offset-0 ${
            fieldErrors.email 
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200 bg-rose-50/30' 
              : 'border-ink-200 focus:border-brand-500 focus:ring-brand-200 bg-surface'
          }`}
          aria-invalid={!!fieldErrors.email}
          aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          placeholder="you@example.com"
        />
        {fieldErrors.email && (
          <p id="email-error" className="mt-1.5 text-xs text-rose-600 font-medium">
            {fieldErrors.email}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink-900">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`w-full rounded-control border px-3 py-2.5 text-sm transition focus:outline-none focus:ring-2 focus:ring-offset-0 ${
            fieldErrors.password 
              ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-200 bg-rose-50/30' 
              : 'border-ink-200 focus:border-brand-500 focus:ring-brand-200 bg-surface'
          }`}
          aria-invalid={!!fieldErrors.password}
          aria-describedby={fieldErrors.password ? 'password-error' : undefined}
          placeholder="••••••••"
        />
        {fieldErrors.password && (
          <p id="password-error" className="mt-1.5 text-xs text-rose-600 font-medium">
            {fieldErrors.password}
          </p>
        )}
      </div>

      {error && (
        <div className="pt-1">
          <Alert tone="error" title="Sign in failed">
            {error}
          </Alert>
        </div>
      )}

      <div className="pt-2">
        <Button
          type="submit"
          className="w-full"
          isLoading={isPending}
          loadingLabel="Signing in…"
        >
          Sign in
        </Button>
      </div>
    </form>
  );
}
