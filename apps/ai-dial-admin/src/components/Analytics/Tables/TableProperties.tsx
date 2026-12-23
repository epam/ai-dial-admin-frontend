'use client';

import { FC, useCallback, useEffect, useMemo, useRef } from 'react';

import {
  ColDef,
  GridApi,
  GridOptions,
  GridReadyEvent,
  IRowNode,
  ITooltipParams,
  ValueGetterParams,
} from 'ag-grid-community';
import { Button, ButtonVariant, Label, Textarea, TextareaResize } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import { TypeCellRenderer } from '@/src/components/Analytics/Common/TypeBadge';
import ClampedDescription from '@/src/components/Analytics/Tables/ClampedDescription';
import ColumnMarkCell from '@/src/components/Analytics/Tables/ColumnMarkCell';
import DraftSchemaEditor from '@/src/components/Analytics/Tables/DraftSchemaEditor';
import TableSchemaSummary from '@/src/components/Analytics/Tables/TableSchemaSummary';
import { ColumnMark, ColumnPanelMode, KeyedEnrichments } from '@/src/components/Analytics/Tables/models';
import { useDraftSchemaForm } from '@/src/components/Analytics/Tables/use-draft-schema-form';
import { useLiveColumnsForm } from '@/src/components/Analytics/Tables/use-live-columns-form';
import { isDropRestrictedColumn } from '@/src/components/Analytics/Tables/utils';
import GridView from '@/src/components/Grid/GridView/GridView';
import { ACTIONS_COLUMN_CEL_ID, NO_BORDER_CLASS, ONE_ACTION_COLUMN } from '@/src/constants/ag-grid';
import { getDeleteOperation } from '@/src/constants/grid-columns/actions';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS, CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableColumn, TableStatus } from '@/src/models/analytics/table';

interface Props {
  table: AnalyticsTable;
  grainKeyRow: AnalyticsTableColumn | null;
  draft: ReturnType<typeof useDraftSchemaForm>;
  live: ReturnType<typeof useLiveColumnsForm>;
  keyedEnrichments: KeyedEnrichments;
  canModify: boolean;
}

const isPinnedRow = (node: IRowNode) => Boolean(node.rowPinned);

const findRowNode = (api: GridApi, id: string): IRowNode | undefined => {
  let found: IRowNode | undefined;
  api.forEachNode((node) => {
    if (node.data?.source_name === id) found = node;
  });
  return found;
};

const TableProperties: FC<Props> = ({ table, grainKeyRow, draft, live, keyedEnrichments, canModify }) => {
  const t = useI18n();
  const gridApiRef = useRef<GridApi | null>(null);
  const lastSelectedIdRef = useRef<string | null>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const isActive = table.status === TableStatus.Active;
  const { panel, columns, deleteColumn, openDetailsPanel } = live;
  const selectedId = panel?.mode === ColumnPanelMode.Details ? panel.id : null;

  useEffect(() => {
    const api = gridApiRef.current;
    if (!api) return;
    api.deselectAll();
    if (selectedId) {
      lastSelectedIdRef.current = selectedId;
      findRowNode(api, selectedId)?.setSelected(true);
      return;
    }
    const previousId = lastSelectedIdRef.current;
    lastSelectedIdRef.current = null;
    const rowIndex = previousId ? findRowNode(api, previousId)?.rowIndex : null;
    if (rowIndex == null) return;
    api.setFocusedCell(rowIndex, 'name');
    gridContainerRef.current?.querySelector<HTMLElement>(`[role="row"][row-index="${rowIndex}"]`)?.focus();
  }, [selectedId, columns]);

  const onOpenColumn = useCallback(
    (column: AnalyticsTableColumn | undefined, node: IRowNode | undefined) => {
      if (!canModify || !column || (node && isPinnedRow(node))) return;
      openDetailsPanel(column.source_name);
    },
    [canModify, openDetailsPanel],
  );

  const isDeleteHidden = useCallback(
    (_api: GridApi, node: IRowNode) => {
      if (isPinnedRow(node)) return true;
      const column = node.data as AnalyticsTableColumn | undefined;
      return !column || isDropRestrictedColumn(table, column, keyedEnrichments);
    },
    [table, keyedEnrichments],
  );

  const columnDefs = useMemo<ColDef[]>(
    () => [
      { headerName: t(AnalyticsTablesI18nKey.ColumnName), field: 'name', flex: 2 },
      { headerName: t(AnalyticsTablesI18nKey.DisplayName), field: 'display_name', flex: 2 },
      { headerName: t(AnalyticsTablesI18nKey.Description), field: 'description', flex: 3 },
      {
        headerName: t(AnalyticsTablesI18nKey.Type),
        field: 'type',
        cellRenderer: TypeCellRenderer,
        tooltipValueGetter: (params: ITooltipParams<AnalyticsTableColumn>) =>
          params.data?.enum_values?.length ? params.data.enum_values.join(', ') : '',
        flex: 1,
      },
      { headerName: t(AnalyticsTablesI18nKey.Tag), field: 'tag', flex: 1 },
      {
        headerName: t(AnalyticsTablesI18nKey.Nullable),
        colId: 'nullable',
        flex: 1,
        cellDataType: false,
        cellRenderer: ColumnMarkCell,
        cellRendererParams: { mark: ColumnMark.Nullable },
        valueGetter: (params: ValueGetterParams<AnalyticsTableColumn>) => String(Boolean(params.data?.nullable)),
      },
      {
        headerName: t(AnalyticsTablesI18nKey.Sensitive),
        colId: 'sensitive',
        flex: 1,
        cellDataType: false,
        cellRenderer: ColumnMarkCell,
        cellRendererParams: { mark: ColumnMark.Sensitive },
        valueGetter: (params: ValueGetterParams<AnalyticsTableColumn>) => String(Boolean(params.data?.sensitive)),
      },
      ...(canModify
        ? [
            {
              ...ONE_ACTION_COLUMN(
                getDeleteOperation<AnalyticsTableColumn>(
                  (column) => column && deleteColumn(column.source_name),
                  isDeleteHidden,
                  'text-error',
                ),
              ),
              cellClass: [NO_BORDER_CLASS, '[&_button]:flex [&_button]:justify-center'],
            },
          ]
        : []),
    ],
    [t, canModify, deleteColumn, isDeleteHidden],
  );

  useEffect(() => {
    const container = gridContainerRef.current;
    if (!container) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== 'Enter' || target.getAttribute('role') !== 'row') return;
      const node = gridApiRef.current?.getDisplayedRowAtIndex(Number(target.getAttribute('row-index')));
      onOpenColumn(node?.data, node ?? undefined);
    };
    container.addEventListener('keydown', onKeyDown);
    return () => container.removeEventListener('keydown', onKeyDown);
  }, [onOpenColumn]);

  const onGridReady = useCallback(
    (event: GridReadyEvent) => {
      gridApiRef.current = event.api;
      if (selectedId) findRowNode(event.api, selectedId)?.setSelected(true);
    },
    [selectedId],
  );

  const additionalGridOptions = useMemo<GridOptions<AnalyticsTableColumn>>(
    () => ({
      pinnedTopRowData: grainKeyRow ? [grainKeyRow] : undefined,
      rowSelection: { mode: 'singleRow', checkboxes: false, enableClickSelection: false },
      onCellClicked: (event) => {
        if (event.column.getColId() === ACTIONS_COLUMN_CEL_ID) return;
        onOpenColumn(event.data, event.node);
      },
    }),
    [grainKeyRow, onOpenColumn],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <TableSchemaSummary table={table} />

      {isActive && table.description && (
        <div className="mb-6">
          {canModify ? (
            <Textarea
              id="table-description"
              containerClassName={CONTROL_WIDTH}
              labelProps={{ label: t(AnalyticsTablesI18nKey.Description) }}
              value={table.description}
              resize={TextareaResize.Vertical}
              rows={3}
              readOnly
            />
          ) : (
            <div className="flex flex-col gap-1">
              <Label label={t(AnalyticsTablesI18nKey.Description)} />
              <ClampedDescription text={table.description} className="text-primary dial-small-text" />
            </div>
          )}
        </div>
      )}

      {isActive && (
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="dial-h3-text">{t(AnalyticsTablesI18nKey.Columns)}</h2>
          {canModify && (
            <Button
              variant={ButtonVariant.Primary}
              label={t(AnalyticsTablesI18nKey.AddColumnTitle)}
              iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
              onClick={live.openAddPanel}
            />
          )}
        </div>
      )}

      <div ref={gridContainerRef} className="flex min-h-0 flex-1 flex-col overflow-auto">
        {isActive ? (
          <GridView
            columnDefs={columnDefs}
            rowData={columns}
            getRowId={(params) => params.data.source_name}
            onGridReady={onGridReady}
            additionalGridOptions={additionalGridOptions}
            emptyDataProps={{ title: t(AnalyticsTablesI18nKey.NoColumns) }}
          />
        ) : (
          <DraftSchemaEditor table={table} draft={draft} />
        )}
      </div>
    </div>
  );
};

export default TableProperties;
