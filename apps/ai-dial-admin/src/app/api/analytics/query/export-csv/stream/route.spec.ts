import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { analyticsDataApi } from '@/src/app/api/api';
import { CSV_STREAM_FAILURE_MESSAGE_TYPE, CSV_STREAM_STARTED_COOKIE } from '@/src/constants/analytics/query-builder';
import { StructuredQuery } from '@/src/models/analytics/query';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { getIsCsvStreamingEnabled } from '@/src/utils/env/get-csv-streaming-toggle';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

import { POST } from './route';

vi.mock('@/src/app/api/api');
vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/utils/env/get-csv-streaming-toggle');

const QUERY = { entity: 'dial_usage_log' } as unknown as StructuredQuery;
const EXPORT_ID = 'export-1';
const CSV = 'id\r\n1\r\n';

const makeRequest = (payload: object | string, origin: string | null = 'http://localhost') => {
  const form = new FormData();
  form.set('payload', typeof payload === 'string' ? payload : JSON.stringify(payload));
  form.set('exportId', EXPORT_ID);

  return new NextRequest('http://localhost/api/analytics/query/export-csv/stream', {
    method: 'POST',
    body: form,
    headers: origin ? { origin, host: 'localhost' } : { host: 'localhost' },
  });
};

const streamOf = (chunks: string[], error?: Error) =>
  new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
      if (error) {
        controller.error(error);
      } else {
        controller.close();
      }
    },
  });

const upstream = (body: ReadableStream<Uint8Array>, headers: Record<string, string> = {}) => ({
  success: true,
  response: new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=UTF-8',
      'Content-Disposition': 'attachment; filename="result.csv"',
      ...headers,
    },
  }),
});

const readRelayMessage = async (res: Response) => {
  const html = await res.text();
  const literal = html.match(/postMessage\((.*), window\.location\.origin\)/)?.[1] ?? 'null';
  return JSON.parse(literal);
};

describe('POST /api/analytics/query/export-csv/stream', () => {
  beforeEach(() => {
    vi.mocked(getIsCsvStreamingEnabled).mockReturnValue(true);
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
    vi.mocked(getIsEnableAuthToggle).mockReturnValue(true);
  });

  test('answers 404 without calling the service while streaming is off', async () => {
    vi.mocked(getIsCsvStreamingEnabled).mockReturnValue(false);

    const res = await POST(makeRequest({ query: QUERY }));

    expect(res.status).toBe(404);
    expect(analyticsDataApi.executeCsvStreamAction).not.toHaveBeenCalled();
  });

  test('streams a structured export with the caller token and the request signal', async () => {
    vi.mocked(analyticsDataApi.executeCsvStreamAction).mockResolvedValue(upstream(streamOf(['id\r\n', '1\r\n'])));

    const req = makeRequest({ query: QUERY });
    const res = await POST(req);

    expect(analyticsDataApi.executeCsvStreamAction).toHaveBeenCalledWith(QUERY, TOKEN_MOCK, req.signal);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/csv; charset=UTF-8');
    expect(res.headers.get('content-disposition')).toContain('attachment; filename="result.csv"');
    expect(res.headers.get('content-length')).toBeNull();
    expect(res.headers.get('set-cookie')).toContain(`${CSV_STREAM_STARTED_COOKIE}=${EXPORT_ID}`);
    expect(await res.text()).toBe(CSV);
  });

  test('streams a sql export through the SQL method', async () => {
    vi.mocked(analyticsDataApi.executeSqlCsvStreamAction).mockResolvedValue(upstream(streamOf([CSV])));

    const req = makeRequest({ sql: 'SELECT 1' });
    await POST(req);

    expect(analyticsDataApi.executeSqlCsvStreamAction).toHaveBeenCalledWith('SELECT 1', TOKEN_MOCK, req.signal);
    expect(analyticsDataApi.executeCsvStreamAction).not.toHaveBeenCalled();
  });

  test('names the file result.csv when the service sent no name', async () => {
    vi.mocked(analyticsDataApi.executeCsvStreamAction).mockResolvedValue(
      upstream(streamOf([CSV]), { 'Content-Disposition': 'attachment' }),
    );

    const res = await POST(makeRequest({ query: QUERY }));

    expect(res.headers.get('content-disposition')).toContain('filename="result.csv"');
  });

  test('errors its own body when the service transfer breaks partway', async () => {
    vi.mocked(analyticsDataApi.executeCsvStreamAction).mockResolvedValue(
      upstream(streamOf(['id\r\n'], new Error('connection reset'))),
    );

    const res = await POST(makeRequest({ query: QUERY }));

    expect(res.status).toBe(200);
    await expect(res.text()).rejects.toThrow('connection reset');
  });

  test('refuses a request from another origin with the relay page', async () => {
    const res = await POST(makeRequest({ query: QUERY }, 'https://evil.example'));

    expect(res.status).toBe(403);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(await readRelayMessage(res)).toMatchObject({
      type: CSV_STREAM_FAILURE_MESSAGE_TYPE,
      exportId: EXPORT_ID,
      envelope: { success: false, status: 403 },
    });
    expect(analyticsDataApi.executeCsvStreamAction).not.toHaveBeenCalled();
  });

  test('refuses a request with no origin', async () => {
    const res = await POST(makeRequest({ query: QUERY }, null));

    expect(res.status).toBe(403);
  });

  test('refuses a caller with no token while auth is enabled', async () => {
    vi.mocked(getUserToken).mockResolvedValue(undefined as never);

    const res = await POST(makeRequest({ sql: 'SELECT 1' }));

    expect(res.status).toBe(401);
    expect(await readRelayMessage(res)).toMatchObject({ envelope: { status: 401 } });
    expect(analyticsDataApi.executeSqlCsvStreamAction).not.toHaveBeenCalled();
  });

  test('refuses a payload carrying neither a query nor a statement', async () => {
    const res = await POST(makeRequest('not json'));

    expect(res.status).toBe(400);
    expect(analyticsDataApi.executeCsvStreamAction).not.toHaveBeenCalled();
  });

  test('relays the service failure before the first byte, slot limit included', async () => {
    vi.mocked(analyticsDataApi.executeCsvStreamAction).mockResolvedValue({
      success: false,
      status: 429,
      errorHeader: 'csv_stream_limit_reached',
      errorMessage: 'every export slot is taken',
      requestId: 'trace-1',
    });

    const res = await POST(makeRequest({ query: QUERY }));

    expect(res.status).toBe(429);
    expect(res.headers.get('content-security-policy')).toMatch(/script-src 'nonce-[^']+'/);
    expect(await readRelayMessage(res)).toEqual({
      type: CSV_STREAM_FAILURE_MESSAGE_TYPE,
      exportId: EXPORT_ID,
      envelope: {
        success: false,
        status: 429,
        errorHeader: 'csv_stream_limit_reached',
        errorMessage: 'every export slot is taken',
        requestId: 'trace-1',
      },
    });
  });

  test('relays a thrown client error as a 500', async () => {
    vi.mocked(analyticsDataApi.executeCsvStreamAction).mockRejectedValue(new Error('socket hang up'));

    const res = await POST(makeRequest({ query: QUERY }));

    expect(res.status).toBe(500);
    expect(await readRelayMessage(res)).toMatchObject({ envelope: { errorMessage: 'socket hang up' } });
  });
});
