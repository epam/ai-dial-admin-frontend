import { CSV_STREAM_FAILURE_MESSAGE_TYPE } from '@/src/constants/analytics/query-builder';
import { CsvExportFailureMessage } from '@/src/models/analytics/query-builder';
import { ServerActionResponse } from '@/src/models/server-action';

const EXPORT_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;

export const toExportId = (value: FormDataEntryValue | null | undefined): string =>
  typeof value === 'string' && EXPORT_ID_PATTERN.test(value) ? value : '';

const createNonce = (): string => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));

const toScriptLiteral = (value: unknown): string =>
  JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');

export const buildCsvExportFailureResponse = (exportId: string, envelope: ServerActionResponse): Response => {
  const nonce = createNonce();
  const message: CsvExportFailureMessage = {
    type: CSV_STREAM_FAILURE_MESSAGE_TYPE,
    exportId,
    envelope: {
      success: false,
      status: envelope.status,
      errorHeader: envelope.errorHeader,
      errorMessage: envelope.errorMessage,
      requestId: envelope.requestId,
    },
  };
  const html = `<!doctype html><html><head><meta charset="utf-8"></head><body><script nonce="${nonce}">window.parent.postMessage(${toScriptLiteral(message)}, window.location.origin);</script></body></html>`;

  return new Response(html, {
    status: envelope.status && envelope.status >= 400 ? envelope.status : 500,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'`,
    },
  });
};
