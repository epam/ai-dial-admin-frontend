'use client';

import { Spinner } from '@epam/ai-dial-ui-kit';
import { ColDef, GridApi, GridOptions, SelectionChangedEvent } from 'ag-grid-community';
import { FC, useCallback, useMemo } from 'react';

import { DEPLOYMENTS_GRID_HEIGHT } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import CheckboxNameCellRenderer from '@/src/components/Grid/CellRenderers/CheckboxNameCellRenderer';
import GridView from '@/src/components/Grid/GridView/GridView';
import { MULTI_ROW_SELECTION_NO_CHECKBOX } from '@/src/constants/ag-grid';
import { EntityFieldsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const GROUP_NAME = 'policy-deployments';
const SELECT_ICON_SIZE = 32;

interface ModelRow {
  name: string;
}

interface Props {
  names: string[];
  selected: string[];
  isLoading?: boolean;
  onChange: (selected: string[]) => void;
}

/**
 * A short grid of model names with a checkbox and an avatar each. Selection the grid restores from `selected`
 * is told apart from the user's own by its event source, so restoring never calls `onChange`.
 */
const DeploymentsPicker: FC<Props> = ({ names, selected, isLoading, onChange }) => {
  const t = useI18n();
  const rows = useMemo<ModelRow[]>(() => names.map((name) => ({ name })), [names]);

  const columnDefs = useMemo<ColDef<ModelRow>[]>(
    () => [
      {
        field: 'name',
        headerName: t(EntityFieldsI18nKey.name),
        flex: 1,
        sortable: false,
        suppressMovable: true,
        cellRenderer: CheckboxNameCellRenderer,
        cellRendererParams: { groupName: GROUP_NAME, idField: 'name', iconSize: SELECT_ICON_SIZE },
        tooltipValueGetter: () => undefined,
      },
    ],
    [t],
  );

  const restoreSelection = useCallback(
    (api: GridApi) => {
      api.forEachNode((node) => node.setSelected(selected.includes(node.data?.name ?? '')));
      api.refreshCells({ force: true });
    },
    [selected],
  );

  const onSelectionChanged = useCallback(
    (event: SelectionChangedEvent<ModelRow>) => {
      event.api.refreshCells({ force: true });
      if (event.source === 'api') return;
      onChange(event.api.getSelectedRows().map((row) => row.name));
    },
    [onChange],
  );

  const additionalGridOptions = useMemo<GridOptions<ModelRow>>(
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
        getRowId={(params) => params.data.name}
        additionalGridOptions={additionalGridOptions}
      />
    </div>
  );
};

export default DeploymentsPicker;
