const fs = require('fs');
const path = require('path');

let packageJson = '';

try {
  packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, '../../package.json'), 'utf-8'));
} catch {
  packageJson = '';
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // NX sets NX_NEXT_OUTPUT_PATH during build; replicates withNx distDir logic without the deprecated wrapper.
  distDir: process.env.NX_NEXT_OUTPUT_PATH ? path.join('../../', process.env.NX_NEXT_OUTPUT_PATH, '.next') : '.next',
  typescript: { tsconfigPath: 'tsconfig.next.json' },
  async redirects() {
    return [
      // The per-type publication pages were merged into the single Approvals pages; a detail
      // redirect carries the type as a query param (the original `?path=` is preserved).
      ...Object.entries({
        application: 'APPLICATION',
        toolset: 'TOOL_SET',
        prompt: 'PROMPT',
        file: 'FILE',
        conversation: 'CONVERSATION',
        skill: 'SKILL',
      }).flatMap(([slug, type]) => [
        { source: `/:prefix/${slug}-publications`, destination: '/publications', permanent: true },
        {
          source: `/:prefix/${slug}-publications/:id`,
          destination: `/publications/:id?type=${type}`,
          permanent: true,
        },
      ]),
      {
        source: '/:prefix/model-deployments/:path',
        destination: '/model-servings/:path',
        permanent: true, // 308 Permanent Redirect (good for SEO)
      },
      // `*-deployments` are the oldest names; they go straight to the unified Containers pages.
      ...['mcp', 'interceptor'].flatMap((slug) => [
        {
          source: `/:prefix/${slug}-deployments/:path`,
          destination: '/containers/:path',
          permanent: true, // 308 Permanent Redirect (good for SEO)
        },
        {
          source: `/:prefix/${slug}-deployments`,
          destination: '/containers',
          permanent: true, // 308 Permanent Redirect (good for SEO)
        },
      ]),
      // The per-type container pages were merged into the single Containers pages. `:path*` carries
      // the container id and the audit detail segment (`/{id}/{activityId}`).
      ...['adapter', 'application', 'interceptor', 'mcp'].flatMap((slug) => [
        {
          source: `/:prefix/${slug}-containers/:path*`,
          destination: '/containers/:path*',
          permanent: true,
        },
        { source: `/:prefix/${slug}-containers`, destination: '/containers', permanent: true },
      ]),
    ];
  },
  transpilePackages: [
    '@epam/ai-dial-ui-kit',
    '@epam/ai-dial-react-file-manager',
    '@epam/ai-dial-attachment-canvas',
    '@epam/ai-dial-chat-shared',
  ],
  // Theme images revalidate every 30 minutes; Next 16's four-hour default would keep them stale longer.
  images: { minimumCacheTTL: 60 },
  experimental: {
    // Allow one MiB of headroom so the server-action limit can reject oversized requests.
    proxyClientMaxBodySize: '67mb',
    serverActions: {
      // Shared across all actions: 64 MiB payload + 1 MiB import config + 1 MiB multipart headroom.
      bodySizeLimit: '66mb',
    },
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: packageJson.version,
  },
  poweredByHeader: false,
  async headers() {
    const securityHeaders = [
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
    ];

    return [
      // Theme images set their own Cache-Control in the route; a config header here would override it.
      {
        source: '/api/themes/:path*',
        headers: securityHeaders,
      },
      {
        source: '/((?!api/v1|api/themes).*)',
        headers: [
          ...securityHeaders,
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate, proxy-revalidate', // Adjust as needed
          },
        ],
      },
      {
        source: '/api/analytics/query/export-csv/stream',
        headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }],
      },
    ];
  },
  webpack(config) {
    config.module.rules.push({
      test: /\.svg$/,
      use: ['@svgr/webpack'],
    });

    // Emit pdfjs's worker as a static URL (webpack equivalent of Vite's `?url` import).
    config.module.rules.push({
      test: /pdf\.worker(\.min)?\.mjs$/,
      type: 'asset/resource',
      generator: { filename: 'static/worker/[hash][ext]' },
    });

    return config;
  },
};

module.exports = nextConfig;
