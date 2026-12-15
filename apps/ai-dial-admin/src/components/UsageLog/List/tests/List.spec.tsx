import { notificationMock } from '@/test-mocks/notification';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { ApplicationRoute } from '@/src/types/routes';
import { TabsI18nKey, TelemetryI18nKey } from '@/src/constants/i18n';

import List from '@/src/components/UsageLog/List/List';
import { TRACES_QUERY } from '@/src/constants/telemetry';
import { USAGE_LOG_TRACES_COLUMNS } from '@/src/constants/grid-columns/grid-columns';

const { showNotification: showNotificationSpy } = notificationMock;

const setGridOptionSpy = vi.fn();
vi.mock('@/src/components/ListView/List', () => ({
  default: ({
    listLabel,
    onGridReady,
    children,
    pageTabs,
  }: {
    listLabel?: string;
    onGridReady?: (event: { api: { setGridOption: typeof setGridOptionSpy } }) => void;
    children?: React.ReactNode;
    pageTabs?: React.ReactNode;
  }) => {
    onGridReady?.({ api: { setGridOption: setGridOptionSpy } });
    return (
      <>
        <h1>{listLabel}</h1>
        {children}
        {pageTabs}
      </>
    );
  },
}));

// The hook ends every fetch with setLoading(false) and chains the next window synchronously, so
// "N calls made and the last grid-loading write is `false`" means the whole fetch chain has settled.
const waitForFetchesToSettle = (getData: ReturnType<typeof vi.fn>, callCount: number) =>
  vi.waitFor(() => {
    expect(getData).toHaveBeenCalledTimes(callCount);
    expect(setGridOptionSpy).toHaveBeenLastCalledWith('loading', false);
  });

describe('List', () => {
  beforeEach(() => {
    setGridOptionSpy.mockClear();
  });

  const timeRange = {
    startDate: new Date('2026-04-01T00:00:00.000Z'),
    endDate: new Date('2026-04-02T00:00:00.000Z'),
  };

  test('renders the list with the provided column config and label', () => {
    const getData = vi.fn().mockResolvedValue({
      success: true,
      response: { data: [], headers: ['completion_time'] },
    });

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
      />,
    );

    expect(screen.getByRole('heading', { name: TabsI18nKey.Traces })).toBeInTheDocument();
  });

  test('forwards the page header actions and tabs for the top-level listing', () => {
    const getData = vi.fn().mockResolvedValue({ success: true, response: { data: [], headers: [] } });
    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
        isListingPage
        pageTitle="Usage Log"
        pageActions={<button>Refresh</button>}
        pageTabs={<div>Source tabs</div>}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Usage Log' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Refresh' })).toBeInTheDocument();
    expect(screen.getByText('Source tabs')).toBeInTheDocument();
  });

  test('forwards the grid-ready event to onGridReady', () => {
    const getData = vi.fn().mockResolvedValue({ success: true, response: { data: [], headers: [] } });
    const onGridReady = vi.fn();

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
        onGridReady={onGridReady}
      />,
    );

    expect(onGridReady).toHaveBeenCalledOnce();
  });

  test('initial fetch sends no limit, no offset, and the user time range in where.$and', async () => {
    const getData = vi.fn().mockResolvedValue({
      success: true,
      response: { data: [], headers: ['completion_time', 'model'] },
    });

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 1);
    const firstCall = getData.mock.calls[0][0];
    expect(firstCall.query.limit).toBeUndefined();
    expect(firstCall.query.offset).toBeUndefined();
    expect(firstCall.query.where?.$and).toEqual(
      expect.arrayContaining([
        { $gte: { left: '_time', right: "'2026-04-01T00:00:00.000Z'" } },
        { $lt: { left: '_time', right: "'2026-04-02T00:00:00.000Z'" } },
      ]),
    );
  });

  test('does not fire a second fetch when initial response is empty (end-of-data)', async () => {
    const getData = vi.fn().mockResolvedValue({
      success: true,
      response: { data: [], headers: ['completion_time'] },
    });

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 1);
    expect(getData).toHaveBeenCalledTimes(1);
  });

  test('re-fetches from offset=0 when timeRange changes', async () => {
    const getData = vi.fn().mockResolvedValue({
      success: true,
      response: { data: [], headers: ['completion_time'] },
    });

    const { rerender } = render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 1);

    const newTimeRange = {
      startDate: new Date('2026-04-02T00:00:00.000Z'),
      endDate: new Date('2026-04-03T00:00:00.000Z'),
    };

    rerender(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={newTimeRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 2);
    const secondCall = getData.mock.calls[1][0];
    expect(secondCall.query.offset).toBeUndefined();
    expect(secondCall.query.where?.$and).toEqual(
      expect.arrayContaining([
        { $gte: { left: '_time', right: "'2026-04-02T00:00:00.000Z'" } },
        { $lt: { left: '_time', right: "'2026-04-03T00:00:00.000Z'" } },
      ]),
    );
  });

  test('auto-fetches the next day when a day returns empty (multi-day range, newest first)', async () => {
    const getData = vi.fn().mockResolvedValue({
      success: true,
      response: { data: [], headers: ['completion_time'] },
    });

    const multiDayRange = {
      startDate: new Date('2026-04-01T00:00:00.000Z'),
      endDate: new Date('2026-04-04T00:00:00.000Z'),
    };

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={multiDayRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 3);

    const firstCall = getData.mock.calls[0][0];
    expect(firstCall.query.where?.$and).toEqual(
      expect.arrayContaining([
        { $gte: { left: '_time', right: "'2026-04-03T00:00:00.000Z'" } },
        { $lt: { left: '_time', right: "'2026-04-04T00:00:00.000Z'" } },
      ]),
    );

    const lastCall = getData.mock.calls[2][0];
    expect(lastCall.query.where?.$and).toEqual(
      expect.arrayContaining([
        { $gte: { left: '_time', right: "'2026-04-01T00:00:00.000Z'" } },
        { $lt: { left: '_time', right: "'2026-04-02T00:00:00.000Z'" } },
      ]),
    );

    expect(getData).toHaveBeenCalledTimes(3);
  });

  test('stops auto-fetching once a day returns enough rows to enable scrolling', async () => {
    const headers = ['completion_time'];
    const enoughRows = Array.from({ length: 150 }, (_, i) => [`2026-04-03T00:00:0${i % 10}.000Z`]);
    const getData = vi
      .fn()
      .mockResolvedValueOnce({ success: true, response: { data: enoughRows, headers } })
      .mockResolvedValue({ success: true, response: { data: [], headers } });

    const multiDayRange = {
      startDate: new Date('2026-04-01T00:00:00.000Z'),
      endDate: new Date('2026-04-04T00:00:00.000Z'),
    };

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={multiDayRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 1);
    expect(getData).toHaveBeenCalledTimes(1);
  });

  test('initial fetch sends orderBy [{ $desc: "_time" }]', async () => {
    const getData = vi.fn().mockResolvedValue({
      success: true,
      response: { data: [], headers: ['completion_time'] },
    });

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={timeRange}
        entityName={null}
      />,
    );

    await waitForFetchesToSettle(getData, 1);
    const firstCall = getData.mock.calls[0][0];
    expect(firstCall.query.orderBy).toEqual([{ $desc: '_time' }]);
  });

  test('error response shows a notification and does not append rows', async () => {
    showNotificationSpy.mockClear();

    const goodResponse = {
      success: true as const,
      response: {
        data: [['2026-04-02T12:00:00.000Z'], ['2026-04-02T13:00:00.000Z']],
        headers: ['completion_time'],
      },
    };
    const errorResponse = {
      success: false as const,
      errorHeader: 'Backend exploded',
      errorMessage: 'something failed',
      requestId: 'req-123',
    };
    const getData = vi.fn().mockResolvedValueOnce(goodResponse).mockResolvedValue(errorResponse);

    render(
      <List
        route={ApplicationRoute.UsageLog}
        getData={getData}
        query={TRACES_QUERY}
        columnDefs={USAGE_LOG_TRACES_COLUMNS}
        listLabel={TabsI18nKey.Traces}
        emptyDataTitle={TelemetryI18nKey.NoTracesTitle}
        timeRange={{
          startDate: new Date('2026-04-01T00:00:00.000Z'),
          endDate: new Date('2026-04-03T00:00:00.000Z'),
        }}
        entityName={null}
      />,
    );

    // Auto-fetch: first window succeeds (2 rows, < MIN_ROWS_TO_ENABLE_SCROLL),
    // second window errors. Only one error notification should fire — the auto-fetch
    // chain stops once we hit the error.
    await waitForFetchesToSettle(getData, 2);
    expect(showNotificationSpy).toHaveBeenCalledOnce();

    const notification = showNotificationSpy.mock.calls[0][0];
    expect(notification.title).toBe('Backend exploded');
    expect(notification.description).toBe('something failed');
    expect(notification.requestId).toBe('req-123');
  });
});
