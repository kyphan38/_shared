'use client';

import { useEffect } from 'react';
import { reportError } from '@/shared/errors/reportErrors';

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error('[__APP__] screen error:', error.name, error.message, error.digest ?? '');
    reportError('__APP__', error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[36rem] flex-col justify-center gap-4 px-5 py-12">
      <h1 className="text-base font-medium text-ink">Something went wrong</h1>
      <p className="text-sm text-muted">
        Your saved data is safe.
        {error.digest ? ` (${error.digest})` : ''}
      </p>
      <div className="flex gap-4 text-sm">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md border border-line-strong bg-surface px-3 py-1.5 text-ink"
        >
          Try again
        </button>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="text-muted hover:text-ink"
        >
          Reload
        </button>
      </div>
    </main>
  );
}
