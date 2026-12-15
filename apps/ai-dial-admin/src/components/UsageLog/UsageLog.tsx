'use client';

import { FC, useCallback, useMemo, useRef, useState } from 'react';

import { OutlinedButton, Tabs } from '@epam/ai-dial-ui-kit';
import { IconRefresh } from '@tabler/icons-react';
import { GridApi, GridReadyEvent } from 'ag-grid-community';
import classNames from 'classnames';

import { getDashboardData } from '@/src/app/[lang]/dashboards/actions';
import TimeFilter from '@/src/components/Common/TimeFilter/TimeFilter';
import { useAppContext } from '@/src/context/AppContext';
import { useTimeFilter } from '@/src/hooks/use-time-filter';
import List from '@/src/components/UsageLog/List/List';
import {
  USAGE_LOG_CONVERSATIONS_COLUMNS,
  USAGE_LOG_MCP_COLUMNS,
  USAGE_LOG_ROUTES_COLUMNS,
  USAGE_LOG_TOOLSET_TRACES_COLUMNS,
  USAGE_LOG_TRACES_COLUMNS,
} from '@/src/constants/grid-columns/grid-columns';
import { ButtonsI18nKey, MenuI18nKey, TabsI18nKey, TelemetryI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { CONVERSATIONS_QUERY, MCP_QUERY, ROUTES_QUERY, TRACES_QUERY } from '@/src/constants/telemetry';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { BaseEntity } from '@/src/models/dial/base-entity';
import { TelemetryQuery } from '@/src/models/telemetry';
import { TimeFilterValue } from '@/src/models/time-range';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab, getUsageLogTabs } from '@/src/utils/tabs/utils';
import { isToolsetRoute } from '@/src/utils/is-view';
import { getEntityFilterName } from '@/src/utils/telemetry';

interface Props {
  route: ApplicationRoute;
  entity?: BaseEntity;
  entityView?: EntityViewTab;
  className?: string;
  defaultTimeFilter?: TimeFilterValue;
  onTimeFilterChange?: (filter: TimeFilterValue) => void;
}

const UsageLog: FC<Props> = ({ route, className, entity, entityView, onTimeFilterChange, defaultTimeFilter }) => {
  const t = useI18n();
  const { telemetryMaxRangeMs } = useAppContext();
  const isListingPage = route === ApplicationRoute.UsageLog && !entity && !entityView;
  const tabs = getUsageLogTabs(t);
  const getReqRef = useRef(useProtectedRequest());
  const gridApiRef = useRef<GridApi | null>(null);

  const [activeTab, setActiveTab] = useState(entityView || EntityViewTab.Traces);
  const { timePeriod, timeRange, isCustom, onTimePeriodChange, onTimeRangeChange } = useTimeFilter({
    defaultTimeFilter,
    onTimeFilterChange,
  });

  const entityFilterName = useMemo(() => getEntityFilterName(route, entity), [route, entity]);

  const getData = useCallback((query: TelemetryQuery) => {
    return getReqRef.current(getDashboardData, query);
  }, []);

  const onGridReady = useCallback((event: GridReadyEvent) => {
    gridApiRef.current = event.api;
  }, []);

  const onChangeActiveTab = useCallback(
    (tab: string) => {
      if (tab !== activeTab) {
        gridApiRef.current = null;
        setActiveTab(tab as EntityViewTab);
      }
    },
    [activeTab],
  );

  const onRefresh = useCallback(() => {
    if (!isCustom && timePeriod) {
      onTimePeriodChange(timePeriod);
    }
    gridApiRef.current?.purgeInfiniteCache();
  }, [timePeriod, isCustom, onTimePeriodChange]);

  const actions = (
    <div className={classNames('flex items-center gap-4', entityView && 'justify-between w-full')}>
      <TimeFilter
        timePeriod={timePeriod}
        onTimePeriodChange={onTimePeriodChange}
        timeRange={timeRange}
        onTimeRangeChange={onTimeRangeChange}
        maxRangeMs={telemetryMaxRangeMs}
      />
      <OutlinedButton
        label={t(ButtonsI18nKey.Refresh)}
        iconBefore={<IconRefresh {...BASE_BUTTON_ICON_PROPS} />}
        onClick={onRefresh}
      />
    </div>
  );

  const sourceTabs = (
    <Tabs tabs={tabs} activeTabId={activeTab} onTabChange={onChangeActiveTab} ariaLabel={t(TabsI18nKey.ListLabel)} />
  );
  const pageTabs = isListingPage ? (
    <div className="flex h-10 min-w-0 shrink-0 items-end px-6">{sourceTabs}</div>
  ) : undefined;

  return (
    <div className={classNames('flex flex-col size-full', className)}>
      {!isListingPage && (
        <div className="flex flex-row h-[40px] justify-between mb-4">
          {!entityView && <div className="flex-1 min-w-0">{sourceTabs}</div>}
          {actions}
        </div>
      )}
      <div className="flex flex-1 overflow-auto min-h-0">
        {activeTab === EntityViewTab.Traces && (
          <List
            isListingPage={isListingPage}
            pageTitle={isListingPage ? t(MenuI18nKey.UsageLog) : undefined}
            pageActions={isListingPage ? actions : undefined}
            pageTabs={pageTabs}
            route={route}
            getData={getData}
            columnDefs={isToolsetRoute(route) ? USAGE_LOG_TOOLSET_TRACES_COLUMNS : USAGE_LOG_TRACES_COLUMNS}
            query={isToolsetRoute(route) ? MCP_QUERY : TRACES_QUERY}
            listLabel={t(TabsI18nKey.Traces)}
            emptyDataTitle={t(TelemetryI18nKey.NoTracesTitle)}
            timeRange={timeRange}
            entityName={entityFilterName}
            onGridReady={onGridReady}
          />
        )}
        {activeTab === EntityViewTab.Conversations && (
          <List
            isListingPage={isListingPage}
            pageTitle={isListingPage ? t(MenuI18nKey.UsageLog) : undefined}
            pageActions={isListingPage ? actions : undefined}
            pageTabs={pageTabs}
            listLabel={t(TabsI18nKey.Conversations)}
            emptyDataTitle={t(TelemetryI18nKey.NoConversationsTitle)}
            route={route}
            getData={getData}
            columnDefs={USAGE_LOG_CONVERSATIONS_COLUMNS}
            query={CONVERSATIONS_QUERY}
            timeRange={timeRange}
            entityName={entityFilterName}
            onGridReady={onGridReady}
          />
        )}
        {activeTab === EntityViewTab.MCP && (
          <List
            isListingPage={isListingPage}
            pageTitle={isListingPage ? t(MenuI18nKey.UsageLog) : undefined}
            pageActions={isListingPage ? actions : undefined}
            pageTabs={pageTabs}
            listLabel={t(TabsI18nKey.MCP)}
            emptyDataTitle={t(TelemetryI18nKey.NoMcpCalls)}
            route={route}
            getData={getData}
            columnDefs={USAGE_LOG_MCP_COLUMNS}
            query={MCP_QUERY}
            timeRange={timeRange}
            entityName={entityFilterName}
            onGridReady={onGridReady}
          />
        )}

        {activeTab === EntityViewTab.Routes && (
          <List
            isListingPage={isListingPage}
            pageTitle={isListingPage ? t(MenuI18nKey.UsageLog) : undefined}
            pageActions={isListingPage ? actions : undefined}
            pageTabs={pageTabs}
            listLabel={t(TabsI18nKey.Routes)}
            emptyDataTitle={t(TelemetryI18nKey.NoRoutes)}
            route={route}
            getData={getData}
            columnDefs={USAGE_LOG_ROUTES_COLUMNS}
            query={ROUTES_QUERY}
            timeRange={timeRange}
            entityName={entityFilterName}
            onGridReady={onGridReady}
          />
        )}
      </div>
    </div>
  );
};

export default UsageLog;
