import { ColDef, ValueFormatterParams, ValueGetterParams } from 'ag-grid-community';

import FormattedValueCellRenderer from '@/src/components/Grid/CellRenderers/FormattedValueCellRenderer';
import { ONE_ACTION_COLUMN } from '@/src/constants/ag-grid';
import { getDuplicateOperation, getEditOperation, getRemoveOperation } from '@/src/constants/grid-columns/actions';
import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { LinkTargetType, ResourceDependency } from '@/src/models/dial/resource-dependency';
import DelegatedLinkTargetCell from '../DelegatedLinkTargetCell';
import { parseLinkUrl } from './link-url';

interface Params {
  t: ReturnType<typeof useI18n>;
  isReadonly?: boolean;
  /** Hides Duplicate while the declaration is at Core's limit. */
  isLimitReached?: boolean;
  getHint?: (link: ResourceDependency) => string | undefined;
  onEdit: (link?: ResourceDependency) => void;
  onDuplicate: (link?: ResourceDependency) => void;
  onRemove: (link?: ResourceDependency) => void;
}

const TYPE_LABEL_KEYS: Record<LinkTargetType, ResourceDependenciesI18nKey> = {
  [LinkTargetType.Model]: ResourceDependenciesI18nKey.TypeModel,
  [LinkTargetType.Application]: ResourceDependenciesI18nKey.TypeApplication,
  [LinkTargetType.Router]: ResourceDependenciesI18nKey.TypeRouter,
  [LinkTargetType.Alias]: ResourceDependenciesI18nKey.TypeAlias,
};

// Declaration order is part of what Core evaluates, so the grid never re-sorts or filters rows.
const TEXT_COLUMN: ColDef = {
  cellRenderer: FormattedValueCellRenderer,
  sortable: false,
  filter: false,
  floatingFilter: false,
};

export const getLinkColumns = ({
  t,
  isReadonly,
  isLimitReached,
  getHint,
  onEdit,
  onDuplicate,
  onRemove,
}: Params): ColDef[] => {
  const columns: ColDef[] = [
    {
      ...TEXT_COLUMN,
      colId: 'link_id',
      headerName: t(ResourceDependenciesI18nKey.LinkId),
      valueGetter: ({ data }: ValueGetterParams<ResourceDependency>) => data?.link_id,
      flex: 1,
    },
    {
      ...TEXT_COLUMN,
      colId: 'type',
      headerName: t(ResourceDependenciesI18nKey.LinkType),
      valueGetter: ({ data }: ValueGetterParams<ResourceDependency>) => parseLinkUrl(data?.target?.url)?.type,
      valueFormatter: ({ value }: ValueFormatterParams) => (value ? t(TYPE_LABEL_KEYS[value as LinkTargetType]) : ''),
      width: 160,
    },
    {
      ...TEXT_COLUMN,
      colId: 'target',
      headerName: t(ResourceDependenciesI18nKey.LinkTarget),
      cellRenderer: DelegatedLinkTargetCell,
      cellRendererParams: { getHint },
      valueGetter: ({ data }: ValueGetterParams<ResourceDependency>) => {
        const url = data?.target?.url;
        const parsed = parseLinkUrl(url);
        if (!parsed) {
          return url;
        }
        return parsed.isPublic ? `${parsed.name} (${t(ResourceDependenciesI18nKey.PublicAlias)})` : parsed.name;
      },
      flex: 2,
    },
  ];

  if (!isReadonly) {
    columns.push(
      { ...ONE_ACTION_COLUMN(getEditOperation(onEdit)), colId: 'edit', floatingFilter: false },
      {
        ...ONE_ACTION_COLUMN(getDuplicateOperation(onDuplicate, () => !!isLimitReached)),
        colId: 'duplicate',
        floatingFilter: false,
      },
      {
        ...ONE_ACTION_COLUMN(getRemoveOperation(onRemove, undefined, 'text-error w-4 h-4')),
        colId: 'remove',
        floatingFilter: false,
      },
    );
  }

  return columns;
};
