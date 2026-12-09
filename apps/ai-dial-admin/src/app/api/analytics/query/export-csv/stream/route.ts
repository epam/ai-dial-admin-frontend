import { cookies, headers } from 'next/headers';
import { NextRequest } from 'next/server';

import { analyticsDataApi } from '@/src/app/api/api';
import {
  CSV_STREAM_EXPORT_ID_FIELD,
  CSV_STREAM_PAYLOAD_FIELD,
  CSV_STREAM_STARTED_COOKIE,
  DEFAULT_CSV_EXPORT_FILE_NAME,
} from '@/src/constants/analytics/query-builder';
import { StructuredQuery } from '@/src/models/analytics/query';
import { ServerActionResponse } from '@/src/models/server-action';
import { buildCsvExportFailureResponse, toExportId } from '@/src/server/analytics/csv-export-relay';
import { buildFilenameDisposition, createReadableStream } from '@/src/utils/api/create-stream-request';
import { getFileNameFromContentDisposition } from '@/src/utils/api/get-file-name';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { getIsCsvStreamingEnabled } from '@/src/utils/env/get-csv-streaming-toggle';

interface StreamExportPayload {
  query?: StructuredQuery;
  sql?: string;
}

const NOT_FOUND = 404;
const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const SERVER_ERROR = 500;
const STARTED_COOKIE_MAX_AGE_SECONDS = 60;

const failure = (status: number, errorHeader: string): ServerActionResponse => ({
  success: false,
  status,
  errorHeader,
});

const isSameOrigin = (req: NextRequest): boolean => {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? req.nextUrl.host;

  if (!origin) {
    return false;
  }

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
};

const parsePayload = (value: FormDataEntryValue | null | undefined): StreamExportPayload => {
  if (typeof value !== 'string') {
    return {};
  }

  try {
    return JSON.parse(value) as StreamExportPayload;
  } catch {
    return {};
  }
};

export async function POST(req: NextRequest) {
  if (!getIsCsvStreamingEnabled()) {
    return new Response(null, { status: NOT_FOUND });
  }

  const form = await req.formData().catch(() => null);
  const exportId = toExportId(form?.get(CSV_STREAM_EXPORT_ID_FIELD));

  if (!isSameOrigin(req)) {
    return buildCsvExportFailureResponse(exportId, failure(FORBIDDEN, 'Forbidden'));
  }

  const isAuthRequired = getIsEnableAuthToggle();
  const token = await getUserToken(isAuthRequired, headers(), cookies());

  if (isAuthRequired && !token) {
    return buildCsvExportFailureResponse(exportId, failure(UNAUTHORIZED, 'Not authenticated'));
  }

  const { query, sql } = parsePayload(form?.get(CSV_STREAM_PAYLOAD_FIELD));

  if (!sql && !query) {
    return buildCsvExportFailureResponse(exportId, failure(BAD_REQUEST, 'A query or a sql statement is required'));
  }

  try {
    const result = sql
      ? await analyticsDataApi.executeSqlCsvStreamAction(sql, token, req.signal)
      : await analyticsDataApi.executeCsvStreamAction(query as StructuredQuery, token, req.signal);

    if (!result.success || !result.response?.body) {
      return buildCsvExportFailureResponse(
        exportId,
        result.success ? failure(SERVER_ERROR, 'Query could not be exported') : result,
      );
    }

    const upstream = result.response;
    const fileName =
      getFileNameFromContentDisposition(upstream.headers.get('content-disposition')) || DEFAULT_CSV_EXPORT_FILE_NAME;
    const responseHeaders = new Headers({
      'Content-Type': upstream.headers.get('content-type') || 'text/csv; charset=UTF-8',
      'Content-Disposition': `attachment; ${buildFilenameDisposition(fileName)}`,
    });

    if (exportId) {
      responseHeaders.append(
        'Set-Cookie',
        `${CSV_STREAM_STARTED_COOKIE}=${exportId}; Path=/; Max-Age=${STARTED_COOKIE_MAX_AGE_SECONDS}; SameSite=Strict`,
      );
    }

    return new Response(createReadableStream(upstream.body as ReadableStream<Uint8Array>), {
      status: 200,
      headers: responseHeaders,
    });
  } catch (error) {
    return buildCsvExportFailureResponse(exportId, {
      ...failure(SERVER_ERROR, 'Query could not be exported'),
      errorMessage: error instanceof Error ? error.message : void 0,
    });
  }
}
