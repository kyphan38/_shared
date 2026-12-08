import type { NextConfig } from 'next';

// Google sign-in lives at <project>.firebaseapp.com/__/auth/*. Serving it on our own
// domain keeps Safari from blocking it as third-party storage.
const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
if (process.env.VERCEL && !projectId) {
  throw new Error('NEXT_PUBLIC_FIREBASE_PROJECT_ID is required on Vercel for /__/auth/* sign-in proxy.');
}

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    if (!projectId) return [];
    return [{ source: '/__/auth/:path*', destination: `https://${projectId}.firebaseapp.com/__/auth/:path*` }];
  },
};

export default nextConfig;
