'use client';

import { useEffect } from 'react';
import { reportError } from '@/shared/errors/reportErrors';

export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    reportError('__APP__', error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          fontFamily: 'system-ui, sans-serif',
          colorScheme: 'light dark',
        }}
      >
        <div style={{ maxWidth: '24rem' }}>
          <h1 style={{ fontSize: '1.125rem', fontWeight: 600, margin: '0 0 .5rem' }}>
            __APP__ could not start
          </h1>
          <p style={{ fontSize: '.875rem', opacity: 0.7, margin: '0 0 1rem' }}>
            Your saved data is safe. Try again.
            {error.digest ? ` (${error.digest})` : ''}
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              border: '1px solid currentColor',
              borderRadius: '.25rem',
              background: 'transparent',
              color: 'inherit',
              padding: '.5rem 1rem',
              fontSize: '.875rem',
              cursor: 'pointer',
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
