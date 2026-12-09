import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import * as actions from '@/src/app/[lang]/test-suites/actions';
import { notificationMock } from '@/test-mocks/notification';

import { useScheduleHistory } from '../use-schedule-history';

vi.mock('@/src/app/[lang]/test-suites/actions', () => ({ getScheduleRuns: vi.fn() }));

const setup = () => {
  const api = { setGridOption: vi.fn(), showNoRowsOverlay: vi.fn() };
  const hook = renderHook(() => useScheduleHistory('s1'));
  hook.result.current.onGridReady({ api } as never);
  return { api, hook };
};

const getDatasource = (api: { setGridOption: ReturnType<typeof vi.fn> }) =>
  api.setGridOption.mock.calls.filter(([key]) => key === 'datasource').at(-1)?.[1] as {
    getRows: (p: unknown) => Promise<void>;
  };

const rows = (startRow: number) => ({
  startRow,
  successCallback: vi.fn(),
  failCallback: vi.fn(),
});

describe('useScheduleHistory', () => {
  beforeEach(() => {
    vi.mocked(actions.getScheduleRuns).mockResolvedValue({
      success: true,
      response: { content: [{ id: 'f1' }], page: 0, size: 100, totalElements: 250, totalPages: 3 },
    } as never);
  });

  test('requests the backend page that holds the first row of the block', async () => {
    const { api } = setup();
    await vi.waitFor(() => expect(getDatasource(api)).toBeTruthy());
    const params = rows(200);

    await getDatasource(api).getRows(params);

    expect(actions.getScheduleRuns).toHaveBeenCalledWith('s1', 2, 100);
    expect(params.successCallback).toHaveBeenCalledWith([{ id: 'f1' }], 250);
  });

  test('reports the total the backend counted', async () => {
    const { api, hook } = setup();
    await vi.waitFor(() => expect(getDatasource(api)).toBeTruthy());

    await getDatasource(api).getRows(rows(0));

    await vi.waitFor(() => expect(hook.result.current.totalElements).toBe(250));
  });

  test('shows the empty overlay when there are no fires', async () => {
    vi.mocked(actions.getScheduleRuns).mockResolvedValue({
      success: true,
      response: { content: [], totalElements: 0 },
    } as never);
    const { api } = setup();
    await vi.waitFor(() => expect(getDatasource(api)).toBeTruthy());

    await getDatasource(api).getRows(rows(0));

    expect(api.showNoRowsOverlay).toHaveBeenCalledOnce();
  });

  test('notifies the backend message and fails the block when loading fails', async () => {
    vi.mocked(actions.getScheduleRuns).mockResolvedValue({ success: false, errorMessage: 'Down' } as never);
    const { api } = setup();
    await vi.waitFor(() => expect(getDatasource(api)).toBeTruthy());
    const params = rows(0);

    await getDatasource(api).getRows(params);

    expect(params.failCallback).toHaveBeenCalledOnce();
    expect(notificationMock.showNotification).toHaveBeenCalledWith(expect.objectContaining({ description: 'Down' }));
  });

  test('fails the block when the request throws', async () => {
    vi.mocked(actions.getScheduleRuns).mockRejectedValue(new Error('boom'));
    const { api } = setup();
    await vi.waitFor(() => expect(getDatasource(api)).toBeTruthy());
    const params = rows(0);

    await getDatasource(api).getRows(params);

    expect(params.failCallback).toHaveBeenCalledOnce();
  });
});
