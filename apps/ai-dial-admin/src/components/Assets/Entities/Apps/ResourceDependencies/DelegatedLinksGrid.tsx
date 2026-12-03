'use client';

import { FC, useCallback, useEffect, useMemo, useRef } from 'react';

import { PrimaryButton, Tooltip } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';
import { GridApi, GridOptions, GridReadyEvent } from 'ag-grid-community';

import GridView from '@/src/components/Grid/GridView/GridView';
import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { ResourceDependency } from '@/src/models/dial/resource-dependency';
import { MAX_DECLARED_DEPENDENCIES } from './constants';
import { getLinkColumns } from './utils/link-columns';

interface Props {
  links: ResourceDependency[];
  /** Whether the whole declaration, requests included, is at Core's limit. */
  isLimitReached?: boolean;
  isReadOnly?: boolean;
  getHint?: (link: ResourceDependency) => string | undefined;
  onAdd: () => void;
  onEdit: (link?: ResourceDependency) => void;
  onDuplicate: (link?: ResourceDependency) => void;
  onRemove: (link?: ResourceDependency) => void;
}

const GRID_OPTIONS: GridOptions = {
  suppressCellFocus: true,
  suppressHeaderFocus: true,
};

const DelegatedLinksGrid: FC<Props> = ({
  links,
  isLimitReached,
  isReadOnly,
  getHint,
  onAdd,
  onEdit,
  onDuplicate,
  onRemove,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isReadonly = isReadOnly || isReadOnlyAdmin;
  const gridApiRef = useRef<GridApi | null>(null);

  const columns = useMemo(
    () => getLinkColumns({ t, isReadonly, isLimitReached, getHint, onEdit, onDuplicate, onRemove }),
    [t, isReadonly, isLimitReached, getHint, onEdit, onDuplicate, onRemove],
  );

  const onGridReady = useCallback(
    (event: GridReadyEvent) => {
      gridApiRef.current = event.api ?? null;
      event.api?.updateGridOptions({ columnDefs: columns, rowData: links });
    },
    [columns, links],
  );

  useEffect(() => {
    if (gridApiRef.current && !gridApiRef.current.isDestroyed()) {
      gridApiRef.current.updateGridOptions({ columnDefs: columns, rowData: links });
    }
  }, [columns, links]);

  const addButton = (
    <PrimaryButton
      iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
      label={t(ResourceDependenciesI18nKey.AddLink)}
      disabled={isLimitReached}
      onClick={onAdd}
    />
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="mb-4 flex flex-row items-center justify-between h-[42px]">
        <h1>{t(ResourceDependenciesI18nKey.LinksHeader, { count: links.length })}</h1>
        {!isReadonly &&
          (isLimitReached ? (
            <Tooltip tooltip={t(ResourceDependenciesI18nKey.AddLimitReached, { max: MAX_DECLARED_DEPENDENCIES })}>
              {addButton}
            </Tooltip>
          ) : (
            addButton
          ))}
      </div>
      <div className="flex-1 min-h-0">
        <GridView
          emptyDataProps={{ title: t(ResourceDependenciesI18nKey.NoLinks) }}
          onGridReady={onGridReady}
          additionalGridOptions={GRID_OPTIONS}
          getIsEmptyData={() => !links.length}
        />
      </div>
    </div>
  );
};

export default DelegatedLinksGrid;
