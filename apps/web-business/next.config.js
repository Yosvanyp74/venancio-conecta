/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    missingSuspenseWithCSRBailout: false,
    externalDir: true,
  },
  images: {
    remotePatterns: [{ protocol: 'http', hostname: 'localhost', port: '3001' }],
  },
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
    NEXT_PUBLIC_CITY: process.env.NEXT_PUBLIC_CITY || 'venancio-aires',
  },
};

module.exports = nextConfig;
