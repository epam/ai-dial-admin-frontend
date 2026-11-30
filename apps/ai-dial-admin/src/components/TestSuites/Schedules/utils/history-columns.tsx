import { ColDef, ICellRendererParams, ValueGetterParams } from 'ag-grid-community';

import RunStatusComponent from '@/src/components/Common/RunStatus/RunStatus';
import LinkCellRenderer from '@/src/components/Grid/CellRenderers/LinkCellRenderer';
import { dateTimeColumn } from '@/src/constants/grid-columns/configs';
import { SchedulesI18nKey } from '@/src/constants/i18n';
import { ScheduleRun, ScheduleRunStatus } from '@/src/models/evaluation/schedule';
import { ApplicationRoute } from '@/src/types/routes';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';

const baseColumn: Partial<ColDef> = { hide: false, filter: false, floatingFilter: false, sortable: false };

const FIRE_STATUS_KEYS: Record<ScheduleRunStatus, SchedulesI18nKey> = {
  [ScheduleRunStatus.Success]: SchedulesI18nKey.FireStatusSuccess,
  [ScheduleRunStatus.Error]: SchedulesI18nKey.FireStatusError,
  [ScheduleRunStatus.InProgress]: SchedulesI18nKey.FireStatusInProgress,
  [ScheduleRunStatus.Missed]: SchedulesI18nKey.FireStatusMissed,
};

/** The evaluation run a fire started; `undefined` for a fire that has none (failed, missed, in progress). */
export const getFireRunHref = (data?: unknown): string | undefined => {
  const runId = (data as ScheduleRun | undefined)?.testSuiteRunId;
  return runId ? getUrnForEntity(ApplicationRoute.Runs, { id: runId }) : undefined;
};

const RunStatusCell = ({ value }: ICellRendererParams<ScheduleRun, string>) => (
  <RunStatusComponent status={value ?? undefined} />
);

/** The trigger status is text, not color alone; the run's own outcome is the separate run-status column. */
export const getScheduleHistoryColumns = (t: (key: string) => string): ColDef[] => [
  {
    ...baseColumn,
    ...dateTimeColumn,
    colId: 'startTime',
    field: 'startTime',
    headerName: t(SchedulesI18nKey.ColumnStarted),
    minWidth: 180,
  },
  {
    ...baseColumn,
    ...dateTimeColumn,
    colId: 'endTime',
    field: 'endTime',
    headerName: t(SchedulesI18nKey.ColumnFinished),
    minWidth: 180,
  },
  {
    ...baseColumn,
    colId: 'status',
    headerName: t(SchedulesI18nKey.ColumnFireStatus),
    valueGetter: ({ data }: ValueGetterParams<ScheduleRun>) => {
      const key = data ? FIRE_STATUS_KEYS[data.status] : undefined;
      return key ? t(key) : data?.status;
    },
  },
  {
    ...baseColumn,
    colId: 'testSuiteRunId',
    field: 'testSuiteRunId',
    headerName: t(SchedulesI18nKey.ColumnRun),
    minWidth: 260,
    cellRenderer: LinkCellRenderer,
    cellRendererParams: { getHref: getFireRunHref },
  },
  {
    ...baseColumn,
    colId: 'testSuiteRunStatus',
    field: 'testSuiteRunStatus',
    headerName: t(SchedulesI18nKey.ColumnRunStatus),
    cellRenderer: RunStatusCell,
  },
];
