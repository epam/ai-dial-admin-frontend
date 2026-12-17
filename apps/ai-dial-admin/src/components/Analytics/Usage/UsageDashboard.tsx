'use client';

import { FC, ReactNode, useCallback, useState } from 'react';

import ListingSurface from '@/src/components/Common/ListingSurface/ListingSurface';
import PageHeader from '@/src/components/Common/PageHeader/PageHeader';
import HelpButton from '@/src/components/Header/HelpButton/HelpButton';
import UsageControls from '@/src/components/Analytics/Usage/Controls/UsageControls';
import { PAGE_SCOPE, VIEW_BREAKDOWN_TABS } from '@/src/components/Analytics/Usage/constants';
import { CallerSource, ComparePeriod, UsageView } from '@/src/components/Analytics/Usage/models';
import UsageBlock from '@/src/components/Analytics/Usage/UsageBlock';
import { useLoadFailureNotice } from '@/src/components/Analytics/Usage/use-load-failure-notice';
import { useUsageWindows } from '@/src/components/Analytics/Usage/use-usage-windows';
import { AnalyticsUsageI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { useTimeFilter } from '@/src/hooks/use-time-filter';
import { useI18n } from '@/src/locales/client';

interface Props {
  callerSource: CallerSource;
  // The dashboard switcher, while custom dashboards are on; it leads the controls row.
  switcher?: ReactNode;
}

/** The standalone Dashboards page: one block, whichever view `View by` names. */
const UsageDashboard: FC<Props> = ({ callerSource, switcher }) => {
  const t = useI18n();

  const [view, setView] = useState<UsageView>(UsageView.Llm);
  const [compare, setCompare] = useState<ComparePeriod>(ComparePeriod.PreviousPeriod);
  const [refreshToken, setRefreshToken] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const timeFilter = useTimeFilter();
  const { windows, resolution } = useUsageWindows({ ...timeFilter, compare, refreshToken });

  // One notice for the page: a failure that reaches both hooks is still one thing that went wrong.
  const notice = useLoadFailureNotice(t(AnalyticsUsageI18nKey.LoadFailed));

  const onRefresh = useCallback(() => setRefreshToken((token) => token + 1), []);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PageHeader title={t(MenuI18nKey.Dashboard)} help={<HelpButton isPageHeader />} />
      <ListingSurface className="flex flex-col gap-5 overflow-auto p-6">
        <UsageControls
          leadingControl={switcher}
          view={view}
          onViewChange={setView}
          compare={compare}
          onCompareChange={setCompare}
          timePeriod={timeFilter.timePeriod}
          onTimePeriodChange={timeFilter.onTimePeriodChange}
          timeRange={timeFilter.timeRange}
          onTimeRangeChange={timeFilter.onTimeRangeChange}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
        />

        <UsageBlock
          view={view}
          scope={PAGE_SCOPE}
          tabs={VIEW_BREAKDOWN_TABS[view]}
          windows={windows}
          resolution={resolution}
          compare={compare}
          refreshToken={refreshToken}
          notice={notice}
          onRefreshingChange={setIsRefreshing}
          callerSource={callerSource}
        />
      </ListingSurface>
    </div>
  );
};

export default UsageDashboard;
