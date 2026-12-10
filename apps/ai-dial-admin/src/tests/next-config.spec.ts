import { createRequire } from 'node:module';
import type { NextConfig } from 'next';
import { describe, expect, test } from 'vitest';

const require = createRequire(import.meta.url);
const nextConfig = require('../../next.config.js') as NextConfig;
const project = require('../../project.json');

describe('Next configuration', () => {
  test('uses webpack for both the production build and development server', () => {
    expect(project.targets.build.options.webpack).toBe(true);
    expect(project.targets.serve.options.webpack).toBe(true);
    expect(nextConfig.webpack).toBeTypeOf('function');
    expect(nextConfig.typescript?.tsconfigPath).toBe('tsconfig.next.json');
  });

  test('preserves the SVGR loader used by webpack', () => {
    const rules: unknown[] = [];
    const context = {} as Parameters<NonNullable<NextConfig['webpack']>>[1];

    nextConfig.webpack?.({ module: { rules } }, context);

    expect(rules).toContainEqual({ test: /\.svg$/, use: ['@svgr/webpack'] });
  });

  test('preserves the server action allowance and theme image cache minimum', () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe('66mb');
    expect(nextConfig.experimental?.proxyClientMaxBodySize).toBe('67mb');
    expect(nextConfig.images?.minimumCacheTTL).toBe(60);
  });

  test('keeps security headers on themes without overriding their cache policy', async () => {
    const headers = await nextConfig.headers!();
    const themeHeaders = headers.find(({ source }) => source === '/api/themes/:path*')?.headers;
    const pageHeaders = headers.find(({ source }) => source === '/((?!api/v1|api/themes).*)')?.headers;

    expect(themeHeaders).toEqual(
      expect.arrayContaining([
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ]),
    );
    expect(themeHeaders?.some(({ key }) => key === 'Cache-Control')).toBe(false);
    expect(pageHeaders).toContainEqual({
      key: 'Cache-Control',
      value: 'no-store, no-cache, must-revalidate, proxy-revalidate',
    });
  });
});
