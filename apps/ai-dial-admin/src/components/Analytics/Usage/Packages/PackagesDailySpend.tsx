'use client';

import { FC, useMemo } from 'react';

import ReactECharts from 'echarts-for-react';

import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import ChartLegend, { ChartLegendEntry } from '@/src/components/Analytics/Usage/Charts/ChartLegend';
import { LegendMarker } from '@/src/components/Analytics/Usage/models';
import { GROUP_BARS_HEIGHT, buildGroupBarsOptions } from '@/src/components/Analytics/Usage/Packages/group-bars-options';
import { BudgetMonth, SpendGroup, SpendSplit } from '@/src/components/Analytics/Usage/Packages/models';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import PackagesSplitSwitcher from '@/src/components/Analytics/Usage/Packages/PackagesSplitSwitcher';
import { useSpendGroupSeries } from '@/src/components/Analytics/Usage/Packages/use-spend-group-series';
import { formatMonthDay } from '@/src/components/Analytics/Usage/Packages/utils';
import { formatGroupedMoney } from '@/src/components/Analytics/Usage/utils/format';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  groups: SpendGroup[] | null;
  split: SpendSplit;
  month: BudgetMonth;
  onSplitChange: (split: SpendSplit) => void;
}

const EVEN_PACE_ENTRY = 'even-pace';

const PackagesDailySpend: FC<Props> = ({ groups, split, month, onSplitChange }) => {
  const t = useI18n();
  const colors = useChartColors();
  const series = useSpendGroupSeries(groups, split);
  const isCost = split === SpendSplit.Cost;

  const options = useMemo(
    () =>
      series == null
        ? null
        : buildGroupBarsOptions(colors, series, month.daysInMonth, {
            dayName: (dayIndex) => formatMonthDay(month, dayIndex),
            value: formatGroupedMoney,
            total: t(AnalyticsPackagesI18nKey.KindTotal),
            evenPace: isCost ? t(AnalyticsPackagesI18nKey.DailyEvenPace) : undefined,
          }),
    [colors, isCost, series, month, t],
  );

  const legend: ChartLegendEntry[] = [
    ...(series ?? []).map(({ id, label, color }) => ({ id, label, color })),
    ...(isCost
      ? [
          {
            id: EVEN_PACE_ENTRY,
            label: t(AnalyticsPackagesI18nKey.DailyEvenPace),
            color: colors.neutral,
            marker: LegendMarker.DashedLine,
          },
        ]
      : []),
  ];

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.DailyTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.DailySubtitle)}
      titleActions={<FieldCaveat hint={t(AnalyticsPackagesI18nKey.NoteDaily)} />}
      headerActions={<PackagesSplitSwitcher split={split} onChange={onSplitChange} />}
      className="flex-[1_1_480px]"
    >
      {options == null ? (
        <PackagesChartLoading height={GROUP_BARS_HEIGHT} />
      ) : (
        <>
          <div className="relative flex-1" style={{ minHeight: GROUP_BARS_HEIGHT }}>
            <div className="absolute inset-0">
              <ReactECharts
                option={options}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'svg' }}
                notMerge
              />
            </div>
          </div>
          <ChartLegend entries={legend} className="mt-3" />
        </>
      )}
    </DashboardCard>
  );
};

export default PackagesDailySpend;
