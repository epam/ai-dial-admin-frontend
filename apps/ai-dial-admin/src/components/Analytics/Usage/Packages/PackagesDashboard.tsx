'use client';

import { FC, ReactNode, useCallback, useMemo, useState } from 'react';

import { IconRefresh } from '@tabler/icons-react';
import { ElementSize, GhostButton, Select } from '@epam/ai-dial-ui-kit';

import { formatMonthLabel, getMonthStart } from '@/src/components/Analytics/Usage/Packages/utils';
import {
  PackagesFilterField,
  PackagesFilters,
  QuerySplit,
  SpendSplit,
} from '@/src/components/Analytics/Usage/Packages/models';
import PackagesBurnUp from '@/src/components/Analytics/Usage/Packages/PackagesBurnUp';
import PackagesDailySpend from '@/src/components/Analytics/Usage/Packages/PackagesDailySpend';
import PackagesLimitUse from '@/src/components/Analytics/Usage/Packages/PackagesLimitUse';
import PackagesFilterBar from '@/src/components/Analytics/Usage/Packages/PackagesFilterBar';
import PackagesKpis from '@/src/components/Analytics/Usage/Packages/PackagesKpis';
import PackagesLoadingShimmer from '@/src/components/Analytics/Usage/Packages/PackagesLoadingShimmer';
import PackagesLimitHits from '@/src/components/Analytics/Usage/Packages/PackagesLimitHits';
import { usePackagesData } from '@/src/components/Analytics/Usage/Packages/use-packages-data';
import { buildFilterOptions, buildPackagesView, getPartsLoading } from '@/src/components/Analytics/Usage/Packages/view';
import { useLoadFailureNotice } from '@/src/components/Analytics/Usage/use-load-failure-notice';
import { AnalyticsPackagesI18nKey, AnalyticsUsageI18nKey, ButtonsI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { RateLimitSchedule } from '@/src/models/system-properties';

const OFFERED_MONTHS = 6;

const NO_FILTERS: PackagesFilters = {
  [PackagesFilterField.CostObject]: [],
  [PackagesFilterField.Budget]: [],
};

interface Props {
  schedule: RateLimitSchedule;
  switcher?: ReactNode;
}

const PackagesDashboard: FC<Props> = ({ schedule, switcher }) => {
  const t = useI18n();
  const notice = useLoadFailureNotice(t(AnalyticsUsageI18nKey.LoadFailed));

  const monthOptions = useMemo(() => {
    const nowMs = Date.now();
    return Array.from({ length: OFFERED_MONTHS }, (_, index) => {
      const startMs = getMonthStart(nowMs, index, schedule);
      return { value: String(startMs), label: formatMonthLabel(startMs, schedule.timezone) };
    });
  }, [schedule]);

  const [monthStartMs, setMonthStartMs] = useState(() => Number(monthOptions[0].value));
  const [filters, setFilters] = useState<PackagesFilters>(NO_FILTERS);
  const [dailySplit, setDailySplit] = useState(SpendSplit.Cost);
  const splits = useMemo(
    (): QuerySplit[] => (dailySplit === SpendSplit.Cost ? [SpendSplit.Kind] : [SpendSplit.Kind, dailySplit]),
    [dailySplit],
  );
  const [refreshToken, setRefreshToken] = useState(0);

  const { raw, pending, pendingSplits, isLoading } = usePackagesData({
    monthStartMs,
    schedule,
    splits,
    refreshToken,
    notice,
  });

  const view = useMemo(() => buildPackagesView(raw, filters), [filters, raw]);
  const filterOptions = useMemo(() => buildFilterOptions(raw), [raw]);
  const loading = useMemo(() => getPartsLoading(pending), [pending]);
  const isEmpty = view.spend?.spent === 0 && view.allocation?.grants.length === 0;

  const onMonthChange = useCallback((next: string) => setMonthStartMs(Number(next)), []);
  const onRefresh = useCallback(() => setRefreshToken((token) => token + 1), []);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-5 overflow-auto">
      <h1 className="dial-h1-text">{t(MenuI18nKey.Dashboard)}</h1>

      <div className="flex flex-row flex-wrap items-center gap-x-3 gap-y-2">
        {switcher}
        <Select
          size={ElementSize.Small}
          className="!w-auto w-[220px]"
          options={monthOptions}
          value={String(monthStartMs)}
          prefix={t(AnalyticsPackagesI18nKey.MonthLabel)}
          ariaLabel={t(AnalyticsPackagesI18nKey.MonthLabel)}
          onChange={(next) => onMonthChange(String(next))}
        />
        <PackagesFilterBar options={filterOptions} filters={filters} onChange={setFilters} />
        <div className="grow" />
        <GhostButton
          iconBefore={<IconRefresh {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          label={t(ButtonsI18nKey.Refresh)}
          disabled={isLoading}
          onClick={onRefresh}
        />
      </div>

      {isEmpty ? (
        <span className="dial-body-text text-secondary">{t(AnalyticsPackagesI18nKey.Empty)}</span>
      ) : (
        <>
          <PackagesKpis view={view} loading={loading} />
          <div className="flex shrink-0 flex-wrap items-stretch gap-3">
            <PackagesLoadingShimmer isLoading={loading.isSpendLoading || pendingSplits.has(SpendSplit.Kind)}>
              <PackagesBurnUp spend={view.spend} allocated={view.allocation?.allocated ?? null} month={view.month} />
            </PackagesLoadingShimmer>
            <PackagesLoadingShimmer
              isLoading={loading.isSpendLoading || (dailySplit !== SpendSplit.Cost && pendingSplits.has(dailySplit))}
            >
              <PackagesDailySpend
                groups={view.spend?.groups[dailySplit] ?? null}
                split={dailySplit}
                month={view.month}
                onSplitChange={setDailySplit}
              />
            </PackagesLoadingShimmer>
          </div>
          <div className="flex shrink-0 flex-wrap items-stretch gap-3">
            <PackagesLoadingShimmer isLoading={loading.isHitsLoading}>
              <PackagesLimitHits hits={view.hits} month={view.month} />
            </PackagesLoadingShimmer>
            <PackagesLoadingShimmer isLoading={loading.isRiskLoading}>
              <PackagesLimitUse buckets={view.risk?.limitUse ?? null} />
            </PackagesLoadingShimmer>
          </div>
        </>
      )}
    </div>
  );
};

export default PackagesDashboard;
