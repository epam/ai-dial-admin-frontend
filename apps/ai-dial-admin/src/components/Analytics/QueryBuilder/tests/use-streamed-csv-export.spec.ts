import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useStreamedCsvExport } from '@/src/components/Analytics/QueryBuilder/use-streamed-csv-export';
import { CSV_STREAM_FAILURE_MESSAGE_TYPE, CSV_STREAM_STARTED_COOKIE } from '@/src/constants/analytics/query-builder';
import { ApiRoute } from '@/src/constants/api-routes';
import { QueryBuilderI18nKey } from '@/src/constants/i18n';
import { QueryMode } from '@/src/models/analytics/query';
import { QueryRequestKind } from '@/src/models/analytics/query-builder';
import { getErrorNotification } from '@/src/utils/notification';
import { notificationMock } from '@/test-mocks/notification';

const EXPORT_ID = '00000000-0000-4000-8000-000000000001';
const SQL_REQUEST = { kind: QueryRequestKind.Sql as const, sql: 'SELECT 1' };

interface SubmittedForm {
  action: string;
  method: string;
  target: string;
  fields: Record<string, string>;
}

const failureMessage = (envelope: object, exportId = EXPORT_ID) =>
  new MessageEvent('message', {
    origin: window.location.origin,
    data: { type: CSV_STREAM_FAILURE_MESSAGE_TYPE, exportId, envelope: { success: false, ...envelope } },
  });

describe('useStreamedCsvExport', () => {
  let submitted: SubmittedForm[];

  beforeEach(() => {
    vi.useFakeTimers();
    submitted = [];
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(EXPORT_ID);
    vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(function (this: HTMLFormElement) {
      submitted.push({
        action: this.getAttribute('action') ?? '',
        method: this.method,
        target: this.target,
        fields: Object.fromEntries(new FormData(this).entries()) as Record<string, string>,
      });
    });
  });

  afterEach(() => {
    document.cookie = `${CSV_STREAM_STARTED_COOKIE}=; Path=/; Max-Age=0`;
    document.querySelectorAll('iframe').forEach((frame) => frame.remove());
    vi.useRealTimers();
  });

  const start = (request: Parameters<ReturnType<typeof useStreamedCsvExport>['startExport']>[0] = SQL_REQUEST) => {
    const hook = renderHook(() => useStreamedCsvExport());
    act(() => hook.result.current.startExport(request));
    return hook;
  };

  test('posts a sql export into a hidden frame and turns busy', () => {
    const { result } = start();

    expect(result.current.isExporting).toBe(true);
    expect(submitted).toEqual([
      {
        action: ApiRoute.AnalyticsQueryCsvStream,
        method: 'post',
        target: `csv-export-${EXPORT_ID}`,
        fields: { payload: JSON.stringify({ sql: 'SELECT 1' }), exportId: EXPORT_ID },
      },
    ]);
    expect(document.querySelector(`iframe[name="csv-export-${EXPORT_ID}"]`)?.hasAttribute('hidden')).toBe(true);
    expect(document.querySelector('form')).toBeNull();
  });

  test('posts a structured export as its query', () => {
    const query = { entity: 'dial_usage_log', mode: QueryMode.Row };

    start({ kind: QueryRequestKind.Structured, query });

    expect(submitted[0].fields.payload).toBe(JSON.stringify({ query }));
  });

  test('ignores a second start while an export is running', () => {
    const { result } = start();

    act(() => result.current.startExport(SQL_REQUEST));

    expect(submitted).toHaveLength(1);
  });

  test('clears the busy state and the cookie once the file starts', async () => {
    const { result } = start();

    document.cookie = `${CSV_STREAM_STARTED_COOKIE}=${EXPORT_ID}; Path=/`;
    await act(() => vi.advanceTimersByTimeAsync(500));

    expect(result.current.isExporting).toBe(false);
    expect(document.cookie).not.toContain(`${CSV_STREAM_STARTED_COOKIE}=${EXPORT_ID}`);
    expect(notificationMock.showNotification).not.toHaveBeenCalled();
  });

  test('stays busy while the cookie names another export', async () => {
    const { result } = start();

    document.cookie = `${CSV_STREAM_STARTED_COOKIE}=another; Path=/`;
    await act(() => vi.advanceTimersByTimeAsync(1500));

    expect(result.current.isExporting).toBe(true);
  });

  test('shows the service message when the export fails before the file starts', () => {
    const { result } = start();

    act(() => {
      window.dispatchEvent(
        failureMessage({ status: 422, errorHeader: 'query_budget_exceeded', errorMessage: 'Budget', requestId: 't-1' }),
      );
    });

    expect(result.current.isExporting).toBe(false);
    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      getErrorNotification(QueryBuilderI18nKey.ExportCsvFailed, 'Budget', 't-1'),
    );
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('says every slot is in use for the slot-limit failure', () => {
    start();

    act(() => {
      window.dispatchEvent(failureMessage({ status: 429, errorHeader: 'csv_stream_limit_reached' }));
    });

    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      getErrorNotification(QueryBuilderI18nKey.ExportCsvFailed, QueryBuilderI18nKey.ExportCsvSlotsBusy),
    );
  });

  test('ignores a failure for another export or from another origin', () => {
    const { result } = start();

    act(() => {
      window.dispatchEvent(failureMessage({ status: 400 }, 'another'));
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://evil.example',
          data: { type: CSV_STREAM_FAILURE_MESSAGE_TYPE, exportId: EXPORT_ID, envelope: { success: false } },
        }),
      );
    });

    expect(result.current.isExporting).toBe(true);
    expect(notificationMock.showNotification).not.toHaveBeenCalled();
  });

  test('gives up waiting after the stream ceiling', async () => {
    const { result } = start();

    await act(() => vi.advanceTimersByTimeAsync(60 * 60 * 1000 + 500));

    expect(result.current.isExporting).toBe(false);
    expect(document.querySelector('iframe')).toBeNull();
  });

  test('removes the frame of an export that has not started when it unmounts', () => {
    const { unmount } = start();

    unmount();

    expect(document.querySelector('iframe')).toBeNull();
  });
});
