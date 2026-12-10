'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import { GridApi, GridOptions, GridReadyEvent, IDatasource, IGetRowsParams } from 'ag-grid-community';

import { getScheduleRuns } from '@/src/app/[lang]/test-suites/actions';
import { infiniteGridOptions, PAGE_SIZE } from '@/src/constants/ag-grid';
import { SchedulesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { ScheduleRun } from '@/src/models/evaluation/schedule';
import { getErrorNotification } from '@/src/utils/notification';

interface Result {
  gridOptions: GridOptions;
  totalElements: number;
  onGridReady: (event: GridReadyEvent) => void;
}

/** Feeds the history grid one backend page per block; the endpoint has no sort or filter to forward. */
export const useScheduleHistory = (scheduleId: string): Result => {
  const t = useI18n();
  const { showNotification } = useNotification();

  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  const [totalElements, setTotalElements] = useState(0);

  const onGridReady = useCallback(({ api }: GridReadyEvent) => setGridApi(api), []);

  const datasource: IDatasource = useMemo(
    () => ({
      getRows: async (params: IGetRowsParams) => {
        gridApi?.setGridOption('loading', true);
        try {
          const res = await getScheduleRuns(scheduleId, Math.floor(params.startRow / PAGE_SIZE), PAGE_SIZE);
          if (!res.success) {
            showNotification(
              getErrorNotification(
                res.errorHeader ?? t(SchedulesI18nKey.HistoryLoadFailed),
                res.errorMessage,
                res.requestId,
              ),
            );
            params.failCallback();
            return;
          }
          const content: ScheduleRun[] = res.response?.content ?? [];
          const total = res.response?.totalElements ?? content.length;
          setTotalElements(total);
          params.successCallback(content, total);
          if (total === 0) {
            gridApi?.showNoRowsOverlay();
          }
        } catch {
          params.failCallback();
        } finally {
          gridApi?.setGridOption('loading', false);
        }
      },
    }),
    [gridApi, scheduleId, showNotification, t],
  );

  useEffect(() => {
    gridApi?.setGridOption('datasource', datasource);
  }, [gridApi, datasource]);

  return { gridOptions: infiniteGridOptions, totalElements, onGridReady };
};
