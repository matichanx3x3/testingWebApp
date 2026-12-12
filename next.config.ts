import type { NextConfig } from 'next';

const isStaticExport = process.env.STATIC_EXPORT === 'true';
const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').trim();
const basePath =
  rawBasePath && rawBasePath !== '/'
    ? `/${rawBasePath.replace(/^\/+|\/+$/g, '')}`
    : '';

const nextConfig: NextConfig = {
  ...(isStaticExport
    ? {
        output: 'export',
        trailingSlash: true,
      }
    : {
        async rewrites() {
          return {
            beforeFiles: [
              {
                source: '/uploads/:filename',
                destination: '/api/uploads/:filename',
              },
            ],
          };
        },
      }),
  ...(basePath ? { basePath } : {}),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
