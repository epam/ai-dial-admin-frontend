'use client';

import { Spinner } from '@epam/ai-dial-ui-kit';
import { ColDef, GridApi, GridOptions, SelectionChangedEvent, ValueFormatterParams } from 'ag-grid-community';
import { FC, useCallback, useMemo } from 'react';

import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';
import { DeploymentRow } from '@/src/components/Assets/Platform/InferencePackages/models';
import { DEPLOYMENTS_GRID_HEIGHT } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import CheckboxNameCellRenderer from '@/src/components/Grid/CellRenderers/CheckboxNameCellRenderer';
import GridView from '@/src/components/Grid/GridView/GridView';
import { MULTI_ROW_SELECTION_NO_CHECKBOX } from '@/src/constants/ag-grid';
import { EntityFieldsI18nKey, InferencePackagesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const GROUP_NAME = 'policy-deployments';
const SELECT_ICON_SIZE = 32;

interface Props {
  rows: DeploymentRow[];
  /** The ids of the checked rows. */
  selected: string[];
  isLoading?: boolean;
  onChange: (selected: string[]) => void;
}

/**
 * A short grid of deployments with a checkbox and an avatar each, and a type column when any row has a kind.
 * Selection the grid restores from `selected` is told apart from the user's own by its event source, so restoring
 * never calls `onChange`.
 */
const DeploymentRowsPicker: FC<Props> = ({ rows, selected, isLoading, onChange }) => {
  const t = useI18n();
  const hasKinds = useMemo(() => rows.some((row) => row.kind != null), [rows]);

  const columnDefs = useMemo<ColDef<DeploymentRow>[]>(() => {
    const nameColumn: ColDef<DeploymentRow> = {
      field: 'label',
      headerName: t(EntityFieldsI18nKey.name),
      flex: 1,
      sortable: false,
      suppressMovable: true,
      cellRenderer: CheckboxNameCellRenderer,
      cellRendererParams: { groupName: GROUP_NAME, idField: 'id', iconSize: SELECT_ICON_SIZE },
      tooltipValueGetter: () => undefined,
    };
    if (!hasKinds) return [nameColumn];

    const kindLabels: Record<DeploymentKind, InferencePackagesI18nKey> = {
      [DeploymentKind.Model]: InferencePackagesI18nKey.DeploymentModel,
      [DeploymentKind.Alias]: InferencePackagesI18nKey.DeploymentAlias,
    };
    return [
      nameColumn,
      {
        field: 'kind',
        headerName: t(InferencePackagesI18nKey.DeploymentType),
        width: 120,
        sortable: false,
        suppressMovable: true,
        valueFormatter: ({ value }: ValueFormatterParams<DeploymentRow, DeploymentKind | undefined>) =>
          value ? t(kindLabels[value]) : '',
        tooltipValueGetter: () => undefined,
      },
    ];
  }, [t, hasKinds]);

  const restoreSelection = useCallback(
    (api: GridApi) => {
      api.forEachNode((node) => node.setSelected(selected.includes(node.data?.id ?? '')));
      api.refreshCells({ force: true });
    },
    [selected],
  );

  const onSelectionChanged = useCallback(
    (event: SelectionChangedEvent<DeploymentRow>) => {
      event.api.refreshCells({ force: true });
      if (event.source === 'api') return;
      onChange(event.api.getSelectedRows().map((row) => row.id));
    },
    [onChange],
  );

  const additionalGridOptions = useMemo<GridOptions<DeploymentRow>>(
    () => ({
      ...MULTI_ROW_SELECTION_NO_CHECKBOX,
      onFirstDataRendered: (event) => restoreSelection(event.api),
      onRowDataUpdated: (event) => restoreSelection(event.api),
      onSelectionChanged,
    }),
    [restoreSelection, onSelectionChanged],
  );

  if (isLoading) {
    return <Spinner size={40} fullWidth />;
  }

  return (
    <div className="flex flex-col" style={{ height: DEPLOYMENTS_GRID_HEIGHT }}>
      <GridView
        columnDefs={columnDefs}
        rowData={rows}
        getRowId={(params) => params.data.id}
        additionalGridOptions={additionalGridOptions}
      />
    </div>
  );
};

export default DeploymentRowsPicker;
