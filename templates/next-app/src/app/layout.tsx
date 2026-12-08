import type { Metadata, Viewport } from 'next';

import { ErrorReporter } from '@/shared/errors/reportErrors';
import ServiceWorkerRegistrar from '@/shared/pwa/ServiceWorkerRegistrar';
import { BG_DARK, BG_LIGHT, themeScript } from '@/shared/theme/theme';
import './globals.css';

const THEME_SCRIPT = themeScript('__APP__.theme');

export const metadata: Metadata = {
  title: '__APP__',
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: BG_LIGHT },
    { media: '(prefers-color-scheme: dark)', color: BG_DARK },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <ErrorReporter app="__APP__" />
        {children}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
