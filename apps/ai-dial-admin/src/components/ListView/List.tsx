'use client';

import { GhostButton, Spinner } from '@epam/ai-dial-ui-kit';
import { IconColumns2 } from '@tabler/icons-react';
import { GridApi, GridReadyEvent } from 'ag-grid-community';
import classNames from 'classnames';
import { MouseEvent, ReactNode, useCallback, useEffect, useState } from 'react';

import ListingSurface from '@/src/components/Common/ListingSurface/ListingSurface';
import PageHeader from '@/src/components/Common/PageHeader/PageHeader';
import GridView, { GridViewProps } from '@/src/components/Grid/GridView/GridView';
import { ICON_ROW_HEIGHT } from '@/src/components/Grid/constants';
import HelpButton from '@/src/components/Header/HelpButton/HelpButton';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import ResetFiltersButton from './Header/ResetFiltersButton';

interface Props<T> extends Omit<GridViewProps<T>, 'showColumnsPanel' | 'toggleColumnsPanel'> {
  listLabel?: ReactNode;
  listLabelAddon?: ReactNode;
  className?: string;
  children?: ReactNode;
  infoPanel?: ReactNode;
  description?: ReactNode;
  toolbar?: ReactNode;
  isGridLoading?: boolean;
  isEnableColumnPanel?: boolean;
  isListingPage?: boolean;
  isGridUnchanged?: boolean;
  pageTabs?: ReactNode;
}

// TODO: rename to List view
const ListEntities = <T extends object>({
  listLabel,
  listLabelAddon,
  isEnableColumnPanel = false,
  isListingPage = false,
  isGridUnchanged = false,
  pageTabs,
  infoPanel,
  description,
  toolbar,
  isGridLoading = false,
  children,
  onGridReady: onGridReadyCallback,
  ...props
}: Props<T>) => {
  const t = useI18n();

  const [showColumnsPanel, setShowColumnsPanel] = useState(false);
  const [gridApi, setGridApi] = useState<GridApi | null>(null);

  const toggleColumnsPanel = useCallback(() => setShowColumnsPanel((prev) => !prev), [setShowColumnsPanel]);

  const onToggleColumnsPanel = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();

      toggleColumnsPanel();
    },
    [toggleColumnsPanel],
  );

  const closeColumnsPanel = useCallback(() => setShowColumnsPanel(false), [setShowColumnsPanel]);

  const onGridReady = useCallback(
    (event: GridReadyEvent) => {
      setGridApi(event.api);
      onGridReadyCallback?.(event);
    },
    [onGridReadyCallback],
  );

  useEffect(() => {
    window.addEventListener('click', closeColumnsPanel);
    return () => window.removeEventListener('click', closeColumnsPanel);
  }, [closeColumnsPanel]);

  const headerActions = (
    <>
      <ResetFiltersButton gridApi={gridApi} />
      {isEnableColumnPanel && (!!props.rowData?.length || props.additionalGridOptions?.rowModelType === 'infinite') && (
        <GhostButton
          label={t(ButtonsI18nKey.Columns)}
          textClassName="whitespace-nowrap mobile:hidden"
          iconBefore={<IconColumns2 {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          aria-pressed={showColumnsPanel}
          onClick={onToggleColumnsPanel}
        />
      )}
      {children}
    </>
  );

  const body = (
    <>
      {description && <div className="mb-4">{description}</div>}
      {toolbar && <div className="mb-4">{toolbar}</div>}
      <div className="flex-1 min-h-0 flex flex-row gap-x-3">
        <div className="flex-1 min-w-0">
          {isGridLoading ? (
            <Spinner size={40} fullWidth />
          ) : (
            <GridView
              showColumnsPanel={showColumnsPanel}
              toggleColumnsPanel={toggleColumnsPanel}
              onGridReady={onGridReady}
              {...props}
              gridClassName={
                classNames(props.gridClassName, isListingPage && !isGridUnchanged && 'listing-page-grid') || undefined
              }
              additionalGridOptions={
                isListingPage && !isGridUnchanged
                  ? { ...props.additionalGridOptions, rowHeight: ICON_ROW_HEIGHT }
                  : props.additionalGridOptions
              }
            />
          )}
        </div>
        {infoPanel}
      </div>
    </>
  );

  return (
    <div className="flex flex-col size-full">
      {listLabel && isListingPage && (
        <PageHeader title={listLabel} help={<HelpButton isPageHeader />}>
          {listLabelAddon}
          {headerActions}
        </PageHeader>
      )}
      {listLabel && !isListingPage && (
        <div className="flex flex-row justify-between mb-3 items-center h-[40px] min-w-0 gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <h1 className="dial-h1-text">{listLabel}</h1>
            {listLabelAddon}
          </div>

          <div className="flex gap-4 items-center min-w-0 flex-1 justify-end">{headerActions}</div>
        </div>
      )}
      {isListingPage && pageTabs}
      {isListingPage ? <ListingSurface className="flex flex-col">{body}</ListingSurface> : body}
    </div>
  );
};

export default ListEntities;
