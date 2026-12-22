'use client';

import { FC, useCallback, useEffect, useMemo, useState } from 'react';

import { ColDef, GridOptions, ICellRendererParams } from 'ag-grid-community';
import {
  Button,
  ButtonVariant,
  ConfirmationPopupVariant,
  ConfirmationPopup,
  EllipsisTooltip,
} from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import { deleteTable, getTables, listTableBackfillRuns } from '@/src/app/[lang]/tables/actions';
import BackfillDrawer from '@/src/components/Analytics/Common/BackfillSidebar/BackfillDrawer';
import IdentityTag from '@/src/components/Analytics/Common/IdentityTag';
import StatusPill from '@/src/components/Analytics/Common/StatusPill';
import TableBackfillBanner from '@/src/components/Analytics/Tables/Backfill/TableBackfillBanner';
import TableBackfillSidebar from '@/src/components/Analytics/Tables/Backfill/TableBackfillSidebar';
import IngestFailuresButton from '@/src/components/Analytics/Tables/IngestFailures/IngestFailuresButton';
import IngestFailuresDrawer from '@/src/components/Analytics/Tables/IngestFailures/IngestFailuresDrawer';
import { IngestFailuresDrawerState } from '@/src/components/Analytics/Tables/IngestFailures/models';
import { useIngestFailuresCount } from '@/src/components/Analytics/Tables/IngestFailures/use-ingest-failures-count';
import { findRunningTableBackfill } from '@/src/components/Analytics/Tables/Backfill/use-table-backfill-runs';
import CreateTablePopup from '@/src/components/Analytics/Tables/CreateTablePopup';
import RestrictedBadge from '@/src/components/Analytics/Tables/RestrictedBadge';
import { RestrictionKind } from '@/src/components/Analytics/Tables/models';
import TableStatusBadge from '@/src/components/Analytics/Tables/TableStatusBadge';
import { TABLE_STATUS_LABEL, TABLE_TYPE_LABEL } from '@/src/components/Analytics/Tables/constants';
import { tableDetailHref } from '@/src/components/Analytics/Tables/utils';
import EmptyFloatingFilter from '@/src/components/Grid/FloatingFilter/EmptyFloatingFilter';
import { ICON_ROW_HEIGHT } from '@/src/components/Grid/constants';
import EntityLinkCell from '@/src/components/Grid/CellRenderers/EntityLinkCell';
import LinkCellRenderer from '@/src/components/Grid/CellRenderers/LinkCellRenderer';
import ListEntities from '@/src/components/ListView/List';
import { useAppContext } from '@/src/context/AppContext';
import { useAnalyticsTablePermissions } from '@/src/hooks/use-analytics-table-permissions';
import { usePolledRead } from '@/src/hooks/use-polled-read';
import { ACTION_COLUMN } from '@/src/constants/ag-grid';
import { getDeleteOperation, getOpenInNewTabOperation } from '@/src/constants/grid-columns/actions';
import { rightAlignedColumn } from '@/src/constants/grid-columns/configs';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { BACKFILL_POLL_INTERVAL_MS } from '@/src/constants/analytics/backfill';
import { AnalyticsTablesI18nKey, BackfillI18nKey, ButtonsI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { ActionMenuOperationDeclaration } from '@/src/models/action-menu-operations';
import { AnalyticsTable, AnalyticsTableType } from '@/src/models/analytics/table';
import { TableBackfillRun, TableBackfillState } from '@/src/models/analytics/table-backfill';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

interface Props {
  initialTables: AnalyticsTable[];
}

const GRID_CLASS_NAME = 'analytics-tables-grid';
const GRID_OPTIONS: GridOptions = { rowHeight: ICON_ROW_HEIGHT };
const PILL_CLASS = 'h-6 px-3';
const ACTIONS_COLUMN_WIDTH = 40;

const TYPE_TONE: Record<AnalyticsTableType, string> = {
  [AnalyticsTableType.Source]: 'text-brown-2 bg-brown',
  [AnalyticsTableType.Enrichment]: 'text-violet-1 bg-violet-1',
};

const TEXT_FILTER: Partial<ColDef> = {
  filter: 'agTextColumnFilter',
  floatingFilter: true,
  filterParams: { maxNumConditions: 1 },
};

const TEXT_BUTTON_FILTER: Partial<ColDef> = { ...TEXT_FILTER, floatingFilterComponent: EmptyFloatingFilter };

const NUMBER_BUTTON_FILTER: Partial<ColDef> = {
  filter: 'agNumberColumnFilter',
  floatingFilter: true,
  floatingFilterComponent: EmptyFloatingFilter,
  filterParams: { maxNumConditions: 1 },
};

const fixedWidth = (width: number): Partial<ColDef> => ({ width, minWidth: width, suppressSizeToFit: true });

const getSourceTableHref = (table?: AnalyticsTable) =>
  table?.source_table ? tableDetailHref(table.source_table) : undefined;

const TablesView: FC<Props> = ({ initialTables }) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const { canCreate, canDelete } = useAnalyticsTablePermissions();
  const { isFullAdmin } = useAppContext();

  const [tables, setTables] = useState<AnalyticsTable[]>(initialTables);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [runningBackfill, setRunningBackfill] = useState<TableBackfillRun | null>(null);
  const [isBackfillOpen, setIsBackfillOpen] = useState(false);
  const [ingestFailures, setIngestFailures] = useState<IngestFailuresDrawerState | null>(null);
  const failuresCount = useIngestFailuresCount(isFullAdmin);

  const reload = useCallback(async () => {
    const read = await getTables();
    if (read.success) {
      setTables(read.response ?? []);
      return;
    }
    showNotification(
      getErrorNotification(t(AnalyticsTablesI18nKey.TablesLoadFailed), read.errorMessage, read.requestId),
    );
  }, [showNotification, t]);

  // The banner knows only whether a run is in progress, so it asks for running runs alone. While the drawer
  // is open its content reads the whole list and hands every answer back, and this stays quiet.
  const onBackfillRunsChange = useCallback((runs: TableBackfillRun[]) => {
    setRunningBackfill(findRunningTableBackfill(runs) ?? null);
  }, []);

  useEffect(() => {
    if (!isFullAdmin) return;

    void (async () => {
      const read = await listTableBackfillRuns(TableBackfillState.Running);
      if (read.success) setRunningBackfill(read.response?.[0] ?? null);
    })();
  }, [isFullAdmin]);

  const readRunningBackfill = useCallback(async () => {
    const read = await listTableBackfillRuns(TableBackfillState.Running);

    return read.success ? (read.response ?? []) : null;
  }, []);

  usePolledRead({
    read: readRunningBackfill,
    onResult: onBackfillRunsChange,
    isTerminal: (runs) => runs.length === 0,
    intervalMs: BACKFILL_POLL_INTERVAL_MS,
    isEnabled: Boolean(runningBackfill) && !isBackfillOpen,
  });

  const onOpenCreate = useCallback(() => setIsCreateOpen(true), []);
  const onCloseCreate = useCallback(() => setIsCreateOpen(false), []);

  const onOpenBackfill = useCallback(() => setIsBackfillOpen(true), []);
  const onCloseBackfill = useCallback(() => setIsBackfillOpen(false), []);

  const onOpenIngestFailures = useCallback(() => setIngestFailures({}), []);
  const onOpenRunFailures = useCallback((backfillRunId: string) => {
    setIsBackfillOpen(false);
    setIngestFailures({ backfillRunId });
  }, []);
  const onCloseIngestFailures = useCallback(() => {
    setIngestFailures(null);
    void failuresCount.reload();
  }, [failuresCount]);

  const onConfirmDelete = async () => {
    if (!deleteTarget) return;
    const name = deleteTarget;
    setDeleteTarget(null);
    const res = await deleteTable(name);
    if (res.success) {
      showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.Deleted)));
      void reload();
    } else {
      showNotification(getErrorNotification(t(AnalyticsTablesI18nKey.ActionFailed), res.errorMessage, res.requestId));
    }
  };

  const rowActions: ActionMenuOperationDeclaration<AnalyticsTable>[] = useMemo(
    () => [
      getOpenInNewTabOperation<AnalyticsTable>((tbl) => {
        if (tbl) window.open(tableDetailHref(tbl.name), '_blank');
      }),
      {
        ...getDeleteOperation<AnalyticsTable>(
          (tbl) => tbl && setDeleteTarget(tbl.name),
          (_api, node) => Boolean((node.data as AnalyticsTable | undefined)?.system) || !canDelete,
        ),
        isDanger: true,
      },
    ],
    [canDelete],
  );

  const columns: ColDef[] = useMemo(
    () => [
      {
        headerName: t(AnalyticsTablesI18nKey.Name),
        field: 'name',
        ...fixedWidth(300),
        ...TEXT_FILTER,
        cellRenderer: ({ data }: ICellRendererParams<AnalyticsTable>) =>
          data && (
            <span className="flex min-w-0 items-center gap-2">
              <EntityLinkCell href={tableDetailHref(data.name)}>
                <EllipsisTooltip className="dial-small-text" text={data.name} />
              </EntityLinkCell>
              {data.permissions?.rows_restricted && <RestrictedBadge kind={RestrictionKind.Rows} />}
              {data.permissions?.columns_restricted && <RestrictedBadge kind={RestrictionKind.Columns} />}
            </span>
          ),
      },
      {
        headerName: t(AnalyticsTablesI18nKey.Description),
        field: 'description',
        flex: 1,
        minWidth: 200,
        ...TEXT_FILTER,
      },
      {
        headerName: t(AnalyticsTablesI18nKey.Type),
        colId: 'type',
        ...fixedWidth(160),
        ...TEXT_FILTER,
        valueGetter: ({ data }) => {
          const type = (data as AnalyticsTable | undefined)?.type;
          return type ? t(TABLE_TYPE_LABEL[type]) : '';
        },
        cellRenderer: ({ data }: ICellRendererParams<AnalyticsTable>) =>
          data?.type ? (
            <StatusPill
              label={t(TABLE_TYPE_LABEL[data.type])}
              toneClassName={TYPE_TONE[data.type]}
              className={PILL_CLASS}
            />
          ) : null,
        tooltipValueGetter: () => undefined,
      },
      {
        headerName: t(AnalyticsTablesI18nKey.SourceTable),
        field: 'source_table',
        ...fixedWidth(200),
        ...TEXT_FILTER,
        cellRenderer: LinkCellRenderer,
        cellRendererParams: { getHref: getSourceTableHref },
      },
      {
        headerName: t(AnalyticsTablesI18nKey.ColumnsCount),
        colId: 'columnsCount',
        ...fixedWidth(120),
        ...NUMBER_BUTTON_FILTER,
        ...rightAlignedColumn,
        valueGetter: (params) => (params.data as AnalyticsTable | undefined)?.column_count ?? 0,
      },
      {
        headerName: t(AnalyticsTablesI18nKey.Status),
        colId: 'status',
        ...fixedWidth(120),
        cellDataType: false,
        ...TEXT_BUTTON_FILTER,
        valueGetter: ({ data }) => {
          const status = (data as AnalyticsTable | undefined)?.status;
          return status ? t(TABLE_STATUS_LABEL[status]) : '';
        },
        cellRenderer: ({ data }: ICellRendererParams<AnalyticsTable>) => (
          <TableStatusBadge status={data?.status} className={PILL_CLASS} />
        ),
        tooltipValueGetter: () => undefined,
      },
      {
        headerName: t(AnalyticsTablesI18nKey.System),
        colId: 'system',
        ...fixedWidth(120),
        ...TEXT_BUTTON_FILTER,
        valueGetter: (params) =>
          (params.data as AnalyticsTable | undefined)?.system ? t(AnalyticsTablesI18nKey.System) : '',
        cellRenderer: ({ value }: ICellRendererParams<AnalyticsTable, string>) =>
          value ? <IdentityTag label={value} className="h-6" /> : null,
        tooltipValueGetter: () => undefined,
      },
      {
        ...ACTION_COLUMN(rowActions),
        width: ACTIONS_COLUMN_WIDTH,
        minWidth: ACTIONS_COLUMN_WIDTH,
        maxWidth: ACTIONS_COLUMN_WIDTH,
      },
    ],
    [t, rowActions],
  );

  return (
    <>
      <ListEntities<AnalyticsTable>
        isListingPage
        isGridUnchanged
        gridClassName={GRID_CLASS_NAME}
        additionalGridOptions={GRID_OPTIONS}
        listLabel={t(MenuI18nKey.Tables)}
        description={
          isFullAdmin && runningBackfill && <TableBackfillBanner run={runningBackfill} onOpen={onOpenBackfill} />
        }
        columnDefs={columns}
        rowData={tables}
        getRowId={(params) => params.data.name}
        getHref={(table) => (table ? tableDetailHref((table as AnalyticsTable).name) : undefined)}
        emptyDataProps={{ title: t(AnalyticsTablesI18nKey.NoTables) }}
      >
        {isFullAdmin && !failuresCount.isUnavailable && (
          <IngestFailuresButton count={failuresCount.parked} onOpen={onOpenIngestFailures} />
        )}
        {isFullAdmin && !runningBackfill && (
          <Button variant={ButtonVariant.Neutral} label={t(BackfillI18nKey.TableTitle)} onClick={onOpenBackfill} />
        )}
        {canCreate && (
          <Button
            variant={ButtonVariant.Primary}
            label={t(ButtonsI18nKey.Create)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
            onClick={onOpenCreate}
          />
        )}
      </ListEntities>

      {deleteTarget && (
        <ConfirmationPopup
          open={!!deleteTarget}
          variant={ConfirmationPopupVariant.Danger}
          header={t(AnalyticsTablesI18nKey.DeleteConfirmTitle)}
          description={
            <div className="flex flex-col gap-y-2">
              <span>{t(AnalyticsTablesI18nKey.DeleteConfirmDescription)}</span>
              <div className="flex flex-row items-center gap-x-1 text-primary dial-small-text">
                <span className="text-secondary shrink-0">{t(AnalyticsTablesI18nKey.Name)}:</span>
                <EllipsisTooltip text={deleteTarget} />
              </div>
            </div>
          }
          confirmLabel={t(AnalyticsTablesI18nKey.DeleteTable)}
          onConfirm={() => void onConfirmDelete()}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      <BackfillDrawer isOpen={isBackfillOpen} onClose={onCloseBackfill} title={t(BackfillI18nKey.TableTitle)}>
        <TableBackfillSidebar
          onRunsChange={onBackfillRunsChange}
          onOpenIngestFailures={failuresCount.isUnavailable ? undefined : onOpenRunFailures}
        />
      </BackfillDrawer>

      {ingestFailures && (
        <IngestFailuresDrawer backfillRunId={ingestFailures.backfillRunId} onClose={onCloseIngestFailures} />
      )}

      {isCreateOpen && <CreateTablePopup tables={tables} onClose={onCloseCreate} onCreated={() => void reload()} />}
    </>
  );
};

export default TablesView;
