'use client';

import { Button, ButtonVariant, Notification, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';
import { IconPlus, IconUsersGroup } from '@tabler/icons-react';
import {
  CellKeyDownEvent,
  ColDef,
  GridApi,
  GridOptions,
  GridReadyEvent,
  ICellRendererParams,
  IRowNode,
  ValueGetterParams,
} from 'ag-grid-community';
import Link from 'next/link';
import { FC, useCallback, useEffect, useMemo, useRef } from 'react';

import BooleanFilter from '@/src/components/Analytics/Tables/access/BooleanFilter';
import ColumnsAccessCell from '@/src/components/Analytics/Tables/access/ColumnsAccessCell';
import NoMatchingRoles from '@/src/components/Analytics/Tables/access/NoMatchingRoles';
import PrivilegeMarkCell from '@/src/components/Analytics/Tables/access/PrivilegeMarkCell';
import RemoveRoleDialog from '@/src/components/Analytics/Tables/access/RemoveRoleDialog';
import RoleTextFloatingFilter from '@/src/components/Analytics/Tables/access/RoleTextFloatingFilter';
import RoleCell from '@/src/components/Analytics/Tables/access/RoleCell';
import RowsAccessCell from '@/src/components/Analytics/Tables/access/RowsAccessCell';
import { EVERYONE_ROLE, PRIVILEGE_COLUMNS } from '@/src/components/Analytics/Tables/access/constants';
import {
  AccessChangeOutcome,
  AccessStatus,
  PrivilegeMark,
  RoleRow,
} from '@/src/components/Analytics/Tables/access/models';
import { RolePanelState } from '@/src/components/Analytics/Tables/access/use-role-panel';
import { TableAccessState } from '@/src/components/Analytics/Tables/access/use-table-access';
import {
  columnsSearchText,
  passesBooleanFilter,
  readableFields,
  roleLabel,
  rowsSearchText,
} from '@/src/components/Analytics/Tables/access/utils';
import { tableDetailHref } from '@/src/components/Analytics/Tables/utils';
import EmptyFloatingFilter from '@/src/components/Grid/FloatingFilter/EmptyFloatingFilter';
import GridView from '@/src/components/Grid/GridView/GridView';
import { ACTIONS_COLUMN_CEL_ID, NO_BORDER_CLASS, ONE_ACTION_COLUMN } from '@/src/constants/ag-grid';
import { getDeleteOperation } from '@/src/constants/grid-columns/actions';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableColumn } from '@/src/models/analytics/table';
import { GridFilterType } from '@/src/types/grid-filter';

interface Props {
  tableName: string;
  columns: AnalyticsTableColumn[];
  sourceTable?: string;
  enrichments: AnalyticsTable[];
  access: TableAccessState;
  panel: RolePanelState;
}

const ROLE_COLUMN_ID = 'role';
const TEXT_FILTER: ColDef = {
  floatingFilterComponent: RoleTextFloatingFilter,
  filterParams: {
    maxNumConditions: 1,
    buttons: ['reset', 'apply'],
    closeOnApply: true,
    filterOptions: [GridFilterType.CONTAINS, GridFilterType.NOT_CONTAINS],
  },
};

const findRowNode = (api: GridApi, role: string): IRowNode | undefined => {
  let found: IRowNode | undefined;
  api.forEachNode((node) => {
    if (node.data?.role === role) found = node;
  });
  return found;
};

const AccessTab: FC<Props> = ({ tableName, columns, sourceTable, enrichments, access, panel }) => {
  const t = useI18n();
  const gridApiRef = useRef<GridApi | null>(null);
  const lastSelectedRoleRef = useRef<string | null>(null);
  const gridContainerRef = useRef<HTMLDivElement>(null);

  const { rows } = access;
  const { openRole, requestRemoval, removedRole } = panel;
  const selectedRole = panel.target?.role ?? null;
  const isReady = access.status === AccessStatus.Ready;
  const isEmptyTable = isReady && rows.length === 0;
  const isEnrichment = sourceTable != null;
  const everyoneWarnings = access.warnings.filter((warning) => warning.role === EVERYONE_ROLE);
  const removedRow = rows.find((row) => row.role === removedRole);

  const fields = useMemo(() => readableFields(tableName, columns, enrichments), [tableName, columns, enrichments]);

  useEffect(() => {
    const api = gridApiRef.current;
    if (!api) return;
    api.deselectAll();
    if (selectedRole) {
      lastSelectedRoleRef.current = selectedRole;
      findRowNode(api, selectedRole)?.setSelected(true);
      return;
    }
    const previousRole = lastSelectedRoleRef.current;
    lastSelectedRoleRef.current = null;
    const rowIndex = previousRole ? findRowNode(api, previousRole)?.rowIndex : null;
    if (rowIndex == null) return;
    api.setFocusedCell(rowIndex, ROLE_COLUMN_ID);
    gridContainerRef.current?.querySelector<HTMLElement>(`[role="row"][row-index="${rowIndex}"]`)?.focus();
  }, [selectedRole, rows]);

  const onOpenRow = useCallback(
    (row: RoleRow | undefined) => {
      if (row && isReady) openRole(row.role);
    },
    [isReady, openRole],
  );

  useEffect(() => {
    const container = gridContainerRef.current;
    if (!container) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== 'Enter' || target.getAttribute('role') !== 'row') return;
      onOpenRow(gridApiRef.current?.getDisplayedRowAtIndex(Number(target.getAttribute('row-index')))?.data);
    };
    container.addEventListener('keydown', onKeyDown);
    return () => container.removeEventListener('keydown', onKeyDown);
  }, [onOpenRow, isEmptyTable]);

  const onGridReady = useCallback(
    (event: GridReadyEvent) => {
      gridApiRef.current = event.api;
      if (selectedRole) findRowNode(event.api, selectedRole)?.setSelected(true);
    },
    [selectedRole],
  );

  const columnDefs = useMemo<ColDef[]>(() => {
    const setOnSource = t(AnalyticsTableAccessI18nKey.SetOnSource);

    return [
      {
        ...TEXT_FILTER,
        headerName: t(AnalyticsTableAccessI18nKey.ColRole),
        colId: ROLE_COLUMN_ID,
        flex: 3,
        minWidth: 180,
        valueGetter: ({ data }: ValueGetterParams<RoleRow>) =>
          data && roleLabel(data.role, t(AnalyticsTableAccessI18nKey.EveryoneLabel)),
        cellRenderer: ({ data }: ICellRendererParams<RoleRow>) => data && <RoleCell row={data} />,
      },
      ...PRIVILEGE_COLUMNS.map(
        ({ key, label }): ColDef => ({
          headerName: t(label),
          colId: key,
          flex: 1,
          minWidth: 80,
          cellDataType: false,
          filter: { component: BooleanFilter, doesFilterPass: passesBooleanFilter },
          floatingFilterComponent: EmptyFloatingFilter,
          valueGetter: ({ data }: ValueGetterParams<RoleRow>) =>
            String(!!data && data.marks[key] !== PrivilegeMark.None),
          cellRenderer: ({ data }: ICellRendererParams<RoleRow>) =>
            data && <PrivilegeMarkCell privilege={t(label)} mark={data.marks[key]} />,
        }),
      ),
      {
        ...TEXT_FILTER,
        headerName: t(AnalyticsTableAccessI18nKey.ColColumns),
        colId: 'columns',
        flex: 3,
        minWidth: 180,
        valueGetter: ({ data }: ValueGetterParams<RoleRow>) =>
          data && (isEnrichment ? setOnSource : columnsSearchText(data, fields, t)),
        cellRenderer: ({ data }: ICellRendererParams<RoleRow>) =>
          data &&
          (isEnrichment ? <span className="text-secondary">{setOnSource}</span> : <ColumnsAccessCell row={data} />),
      },
      {
        ...TEXT_FILTER,
        headerName: t(AnalyticsTableAccessI18nKey.ColRows),
        colId: 'rows',
        flex: 3,
        minWidth: 180,
        valueGetter: ({ data }: ValueGetterParams<RoleRow>) =>
          data && (isEnrichment ? setOnSource : rowsSearchText(data, fields, t)),
        cellRenderer: ({ data }: ICellRendererParams<RoleRow>) =>
          data &&
          (isEnrichment ? (
            <span className="text-secondary">{setOnSource}</span>
          ) : (
            <RowsAccessCell row={data} fields={fields} />
          )),
      },
      {
        ...ONE_ACTION_COLUMN(
          getDeleteOperation<RoleRow>(
            (row) => row && requestRemoval(row.role),
            () => !isReady,
            'text-error',
          ),
        ),
        cellClass: [NO_BORDER_CLASS, '[&_button]:flex [&_button]:justify-center'],
      },
    ];
  }, [t, fields, isEnrichment, isReady, requestRemoval]);

  const additionalGridOptions = useMemo<GridOptions<RoleRow>>(
    () => ({
      enableFilterHandlers: true,
      rowSelection: { mode: 'singleRow', checkboxes: false, enableClickSelection: false },
      overlayComponentSelector: ({ overlayType }) =>
        overlayType === 'noMatchingRows' ? { component: NoMatchingRoles } : undefined,
      onCellClicked: (event) => {
        if (event.column.getColId() !== ACTIONS_COLUMN_CEL_ID) onOpenRow(event.data);
      },
      onCellKeyDown: (event) => {
        const { event: keyboardEvent, column } = event as CellKeyDownEvent<RoleRow>;
        const target = keyboardEvent?.target as HTMLElement | null;
        const isCellFocused = target?.getAttribute('role') === 'gridcell';
        const isEnter = (keyboardEvent as KeyboardEvent | null)?.key === 'Enter';
        if (isEnter && isCellFocused && column.getColId() !== ACTIONS_COLUMN_CEL_ID) onOpenRow(event.data);
      },
    }),
    [onOpenRow],
  );

  const onRemove = async (role: string): Promise<AccessChangeOutcome> => {
    const outcome = await access.removeRole(role);
    if (outcome === AccessChangeOutcome.Done && selectedRole === role) panel.close();

    return outcome;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 className="dial-h3-text">{t(AnalyticsTableAccessI18nKey.RolesTitle)}</h2>
        <Button
          variant={ButtonVariant.Primary}
          iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          label={t(AnalyticsTableAccessI18nKey.AddRole)}
          disabled={!isReady}
          onClick={panel.openAdd}
        />
      </div>

      {isEnrichment && (
        <p className="dial-small-text text-secondary">
          {t(AnalyticsTableAccessI18nKey.EnrichmentNote)}{' '}
          {!!sourceTable && (
            <Link href={tableDetailHref(sourceTable)} className="text-accent underline">
              {sourceTable}
            </Link>
          )}
        </p>
      )}
      {everyoneWarnings.map((warning) => (
        <Notification
          key={`${warning.key}:${warning.reason}`}
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          message={warning.message}
        />
      ))}

      {isEmptyTable ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
          <IconUsersGroup size={32} className="text-secondary" aria-hidden />
          <span className="dial-body-semi-text">{t(AnalyticsTableAccessI18nKey.EmptyTitle)}</span>
          <span className="dial-small-text text-secondary">{t(AnalyticsTableAccessI18nKey.EmptyDescription)}</span>
        </div>
      ) : (
        <div ref={gridContainerRef} className="flex min-h-0 flex-1 flex-col overflow-auto">
          <GridView
            columnDefs={columnDefs}
            rowData={rows}
            getRowId={(params) => params.data.role}
            onGridReady={onGridReady}
            additionalGridOptions={additionalGridOptions}
          />
        </div>
      )}

      {removedRow && (
        <RemoveRoleDialog
          tableName={tableName}
          row={removedRow}
          fields={fields}
          onRemove={onRemove}
          onClose={panel.closeRemoval}
        />
      )}
    </div>
  );
};

export default AccessTab;
