import type { Metadata, Viewport } from 'next';

import ServiceWorkerRegistrar from '@/shared/pwa/ServiceWorkerRegistrar';
import './globals.css';

export const metadata: Metadata = {
  title: '__APP__',
  icons: { icon: '/favicon.svg' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
    { media: '(prefers-color-scheme: dark)', color: '#111111' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
