import { afterEach, describe, expect, test, vi } from 'vitest';

import { isPublicHttpUrl, streamExternalFile } from '../external-file';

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

describe('Server :: Files :: streamExternalFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('responds 400 for a non-public URL without fetching', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const res = await streamExternalFile('http://127.0.0.1/a.pdf', true);

    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('streams inline for preview and as attachment for download', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('pdf', { headers: { 'Content-Type': 'application/pdf' } }))),
    );

    const preview = await streamExternalFile('https://8.8.8.8/dir/a%20b.pdf', true);
    const download = await streamExternalFile('https://8.8.8.8/dir/a%20b.pdf', false);

    expect(preview.headers.get('Content-Type')).toBe('application/pdf');
    expect(preview.headers.get('Content-Disposition')).toBe('inline');
    expect(download.headers.get('Content-Disposition')).toContain('attachment; filename="a b.pdf"');
  });

  test('passes through an upstream error status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('nope', { status: 404 }))),
    );

    expect((await streamExternalFile('https://8.8.8.8/a.pdf', true)).status).toBe(404);
  });
});
