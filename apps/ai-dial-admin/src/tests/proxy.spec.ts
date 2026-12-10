import { Buffer } from 'node:buffer';
import { encode } from 'next-auth/jwt';
import { NextRequestWithAuth } from 'next-auth/middleware';
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server';
import { NextFetchEvent, NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { CspHeader } from '@/src/utils/security/models';

const NONCE_PATTERN = /'nonce-([^']+)'/;

const runProxy = async (path: string, cookie?: string): Promise<Response> => {
  const { default: proxy } = await import('@/src/proxy');
  const request = new NextRequest(`http://localhost${path}`, {
    headers: cookie ? { cookie } : {},
  }) as NextRequestWithAuth;
  const response = await proxy(request, {} as NextFetchEvent);

  if (!response) {
    throw new Error('The proxy returned no response');
  }

  return response;
};

describe('proxy', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('NEXTAUTH_URL', '');
    vi.stubEnv('NEXTAUTH_COOKIE_PREFIX', undefined);
    vi.stubEnv('CSP_MODE', undefined);
  });

  test.each(['/api/health', '/_next/static/example.js', '/_next/image', '/images/logo.svg', '/favicon.svg'])(
    'does not run for excluded path %s',
    async (url) => {
      const { config } = await import('@/src/proxy');

      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
    },
  );

  test('runs for a locale page', async () => {
    const { config } = await import('@/src/proxy');

    expect(unstable_doesMiddlewareMatch({ config, url: '/en/home' })).toBe(true);
  });

  test('redirects to sign in when authentication is enabled and no session exists', async () => {
    vi.stubEnv('NEXTAUTH_URL', 'http://localhost/api/auth');
    vi.stubEnv('NEXTAUTH_SECRET', 'test-secret');

    const response = await runProxy('/en/home');
    const location = new URL(response.headers.get('location')!);

    expect(location.pathname).toBe('/api/auth/signin');
    expect(location.searchParams.get('callbackUrl')).toBe('/en/home');
  });

  test('applies locale and CSP when authentication accepts a session', async () => {
    vi.stubEnv('NEXTAUTH_URL', 'http://localhost/api/auth');
    vi.stubEnv('NEXTAUTH_SECRET', 'test-secret');
    // jose uses Node's TextEncoder, whose Uint8Array belongs to the Node realm, not jsdom's.
    vi.stubGlobal('Uint8Array', Object.getPrototypeOf(Buffer.prototype).constructor);
    const token = await encode({ secret: 'test-secret', token: { sub: 'test-user' } });

    const response = await runProxy('/en/home', `next-auth.session-token=${token}`);

    expect(response.headers.get('X-Next-Locale')).toBe('en');
    expect(response.headers.get(CspHeader.Enforce)).toMatch(NONCE_PATTERN);
  });

  test('sends an enforcing policy with a page when the mode is not set', async () => {
    const response = await runProxy('/en/home');

    expect(response.headers.get(CspHeader.Enforce)).toContain("default-src 'self'");
    expect(response.headers.get(CspHeader.ReportOnly)).toBeNull();
  });

  test('sends a report-only policy with a page when the mode is report-only', async () => {
    vi.stubEnv('CSP_MODE', 'report-only');

    const response = await runProxy('/en/home');

    expect(response.headers.get(CspHeader.ReportOnly)).toContain("default-src 'self'");
    expect(response.headers.get(CspHeader.Enforce)).toBeNull();
  });

  test.each([
    [undefined, CspHeader.Enforce],
    ['report-only', CspHeader.ReportOnly],
  ])('passes the same policy to the renderer on the request headers when the mode is "%s"', async (mode, header) => {
    vi.stubEnv('CSP_MODE', mode);

    const response = await runProxy('/en/home');
    const policy = response.headers.get(header);

    expect(policy).toMatch(NONCE_PATTERN);
    expect(response.headers.get(`x-middleware-request-${header.toLowerCase()}`)).toBe(policy);
  });

  test('generates a new nonce for every response', async () => {
    const first = await runProxy('/en/home');
    const second = await runProxy('/en/home');

    expect(first.headers.get(CspHeader.Enforce)).not.toBe(second.headers.get(CspHeader.Enforce));
  });

  test('keeps the locale header and cookie of the i18n middleware', async () => {
    const response = await runProxy('/en/home');

    expect(response.headers.get('X-Next-Locale')).toBe('en');
    expect(response.headers.get('set-cookie')).toContain('Next-Locale=en');
  });

  test('returns the i18n redirect without a policy for a path without a locale', async () => {
    const response = await runProxy('/home');

    expect(response.headers.get('location')).toBe('http://localhost/en/home');
    expect(response.headers.get(CspHeader.ReportOnly)).toBeNull();
    expect(response.headers.get(CspHeader.Enforce)).toBeNull();
  });
});
