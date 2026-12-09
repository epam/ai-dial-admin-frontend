import { describe, expect, test } from 'vitest';

import { buildCsvExportFailureResponse, toExportId } from '@/src/server/analytics/csv-export-relay';

describe('toExportId', () => {
  test('keeps an id of letters, digits and dashes', () => {
    expect(toExportId('00000000-0000-4000-8000-000000000001')).toBe('00000000-0000-4000-8000-000000000001');
  });

  test.each([null, undefined, '', 'a;b', 'x\r\nSet-Cookie: y', 'a'.repeat(65)])('drops %j', (value) => {
    expect(toExportId(value)).toBe('');
  });
});

describe('buildCsvExportFailureResponse', () => {
  test('cannot be broken out of by a script tag in the service message', async () => {
    const res = buildCsvExportFailureResponse('id-1', {
      success: false,
      status: 400,
      errorMessage: '</script><script>alert(1)</script>&',
    });
    const html = await res.text();

    expect(html.match(/<\/script>/g)).toHaveLength(1);
    expect(html).toContain('\\u003c/script\\u003e\\u003cscript\\u003ealert(1)\\u003c/script\\u003e\\u0026');
  });

  test('answers a status below 400 as a server error', () => {
    expect(buildCsvExportFailureResponse('id-1', { success: false, status: 0 }).status).toBe(500);
  });

  test('allows only its own nonce-tagged script', async () => {
    const res = buildCsvExportFailureResponse('id-1', { success: false, status: 401 });
    const nonce = res.headers.get('content-security-policy')?.match(/'nonce-([^']+)'/)?.[1];

    expect(res.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(await res.text()).toContain(`<script nonce="${nonce}">`);
  });
});
