import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@quitehours/shared',
    '@quitehours/api-client',
    '@quitehours/validation',
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
