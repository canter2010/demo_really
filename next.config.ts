import type { NextConfig } from 'next';
import { networkInterfaces } from 'node:os';

const localOrigins = Object.values(networkInterfaces()).flatMap(entries => entries ?? [])
  .filter(entry => entry.family === 'IPv4' && !entry.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(entry.address))
  .map(entry => entry.address);

const nextConfig: NextConfig = {
  allowedDevOrigins: localOrigins,
  experimental: { serverActions: { bodySizeLimit: '13mb' } },
  images: {
    localPatterns: [
      { pathname: '/**', search: '' },
      { pathname: '/images/**', search: '?v=2' },
    ],
  },
};

export default nextConfig;
