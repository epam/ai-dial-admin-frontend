import { beforeEach, describe, expect, test, vi } from 'vitest';

import { isPublicHttpUrl, publicOnlyLookup, streamExternalFile } from '@/src/server/files/external-file';

const mocks = vi.hoisted(() => ({
  dnsLookup: vi.fn(),
  undiciFetch: vi.fn(),
}));

vi.mock('node:dns/promises', async (importOriginal) => {
  const { default: defaults, ...original } = await importOriginal<
    typeof import('node:dns/promises') & { default: object }
  >();
  // Both the named export and the `default` object are replaced: the bundler may read either.
  return { ...original, default: { ...defaults, lookup: mocks.dnsLookup }, lookup: mocks.dnsLookup };
});
vi.mock('undici', async (importOriginal) => ({
  ...(await importOriginal<typeof import('undici')>()),
  fetch: mocks.undiciFetch,
}));

const PUBLIC_ADDRESS = { address: '93.184.216.34', family: 4 };

describe('Server :: Files :: isPublicHttpUrl', () => {
  test.each([
    'ftp://example.com/a.pdf',
    'not a url',
    'http://localhost/a.pdf',
    'http://127.0.0.1/a.pdf',
    'http://10.0.0.5/a.pdf',
    'http://192.168.1.1/a.pdf',
    'http://169.254.169.254/latest/meta-data',
    'http://[::1]/a.pdf',
    'http://[::ffff:127.0.0.1]/a.pdf',
  ])('rejects %s', async (url) => {
    expect(await isPublicHttpUrl(url)).toBeNull();
  });

  test('accepts a public IP literal', async () => {
    expect((await isPublicHttpUrl('https://8.8.8.8/a.pdf'))?.hostname).toBe('8.8.8.8');
  });
});

describe('Server :: Files :: publicOnlyLookup', () => {
  beforeEach(() => {
    mocks.dnsLookup.mockReset();
  });

  test('answers with the resolved address for a public host', async () => {
    mocks.dnsLookup.mockResolvedValue([PUBLIC_ADDRESS]);
    const callback = vi.fn();

    publicOnlyLookup('example.com', {}, callback);

    await vi.waitFor(() => expect(callback).toHaveBeenCalledWith(null, PUBLIC_ADDRESS.address, PUBLIC_ADDRESS.family));
  });

  test('answers with every resolved address when the socket asks for all of them', async () => {
    mocks.dnsLookup.mockResolvedValue([PUBLIC_ADDRESS]);
    const callback = vi.fn();

    publicOnlyLookup('example.com', { all: true }, callback);

    await vi.waitFor(() => expect(callback).toHaveBeenCalledWith(null, [PUBLIC_ADDRESS]));
  });

  test.each([
    ['a private address', [{ address: '127.0.0.1', family: 4 }]],
    ['a private address among public ones', [PUBLIC_ADDRESS, { address: '10.0.0.5', family: 4 }]],
    ['a private IPv6 address', [{ address: '::1', family: 6 }]],
    ['no address', []],
  ])('refuses a host that resolves to %s', async (_label, addresses) => {
    mocks.dnsLookup.mockResolvedValue(addresses);
    const callback = vi.fn();

    publicOnlyLookup('rebind.example', {}, callback);

    await vi.waitFor(() => expect(callback).toHaveBeenCalledWith(expect.any(Error), ''));
  });

  test('refuses a host that does not resolve', async () => {
    mocks.dnsLookup.mockRejectedValue(new Error('ENOTFOUND'));
    const callback = vi.fn();

    publicOnlyLookup('missing.example', {}, callback);

    await vi.waitFor(() => expect(callback).toHaveBeenCalledWith(expect.any(Error), ''));
  });
});

describe('Server :: Files :: streamExternalFile', () => {
  beforeEach(() => {
    mocks.undiciFetch.mockReset();
  });

  test('responds 400 for a non-public URL without fetching', async () => {
    const res = await streamExternalFile('http://127.0.0.1/a.pdf', true);

    expect(res.status).toBe(400);
    expect(mocks.undiciFetch).not.toHaveBeenCalled();
  });

  test('fetches without following redirects through the connect-time guard', async () => {
    mocks.undiciFetch.mockResolvedValue(new Response('pdf'));

    await streamExternalFile('https://8.8.8.8/a.pdf', true);

    expect(mocks.undiciFetch).toHaveBeenCalledWith(
      expect.any(URL),
      expect.objectContaining({ redirect: 'error', dispatcher: expect.anything() }),
    );
  });

  test('streams inline for preview and as attachment for download', async () => {
    mocks.undiciFetch.mockImplementation(() =>
      Promise.resolve(new Response('pdf', { headers: { 'Content-Type': 'application/pdf' } })),
    );

    const preview = await streamExternalFile('https://8.8.8.8/dir/a%20b.pdf', true);
    const download = await streamExternalFile('https://8.8.8.8/dir/a%20b.pdf', false);

    expect(preview.headers.get('Content-Type')).toBe('application/pdf');
    expect(preview.headers.get('Content-Disposition')).toBe('inline');
    expect(download.headers.get('Content-Disposition')).toContain('attachment; filename="a b.pdf"');
  });

  test.each([404, 401, 500])('reports an upstream %i as 502', async (status) => {
    mocks.undiciFetch.mockResolvedValue(new Response('nope', { status }));

    expect((await streamExternalFile('https://8.8.8.8/a.pdf', true)).status).toBe(502);
  });

  test('responds 502 when the upstream request fails', async () => {
    mocks.undiciFetch.mockRejectedValue(new Error('ECONNRESET'));

    expect((await streamExternalFile('https://8.8.8.8/a.pdf', true)).status).toBe(502);
  });
});
