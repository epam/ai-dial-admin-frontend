'use client';

import { ColDef } from 'ag-grid-community';
import { FC, useMemo } from 'react';

import { PackageOption } from '@/src/components/Assets/Platform/InferencePackages/models';
import { DEPLOYMENTS_GRID_HEIGHT } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import RadioNameCellRenderer from '@/src/components/Grid/CellRenderers/RadioNameCellRenderer';
import RadioSelectGrid from '@/src/components/Grid/GridView/RadioSelectGrid';
import { EntityFieldsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

const GROUP_NAME = 'policy-package';
const SELECT_ICON_SIZE = 32;

interface Props {
  packages: PackageOption[];
  /** The selected package's name, if one is. */
  selected?: string;
  isLoading?: boolean;
  onChange: (name: string) => void;
}

/**
 * The stored packages as a short grid with one radio each, like the models grid but with a single choice. An empty
 * grid names the missing packages instead of showing a blank panel.
 */
const PackagePicker: FC<Props> = ({ packages, selected, isLoading, onChange }) => {
  const t = useI18n();

  const columnDefs = useMemo<ColDef<PackageOption>[]>(
    () => [
      {
        field: 'name',
        headerName: t(EntityFieldsI18nKey.name),
        flex: 1,
        sortable: false,
        suppressMovable: true,
        cellRenderer: RadioNameCellRenderer,
        cellRendererParams: { groupName: GROUP_NAME, idField: 'name', iconSize: SELECT_ICON_SIZE },
        tooltipValueGetter: () => undefined,
      },
      {
        field: 'description',
        headerName: t(EntityFieldsI18nKey.description),
        flex: 2,
        sortable: false,
        suppressMovable: true,
      },
    ],
    [t],
  );

  return (
    <div className="flex flex-col" style={{ height: DEPLOYMENTS_GRID_HEIGHT }}>
      <RadioSelectGrid
        data={packages}
        columnDefs={columnDefs}
        idField="name"
        selectedId={selected}
        emptyTitle={t(PolicyAssignmentsI18nKey.NoPackages)}
        isLoading={isLoading}
        isRadioInNameColumn
        onSelect={(item) => onChange(item.name)}
      />
    </div>
  );
};

export default PackagePicker;
