'use client';

import { FC, useMemo } from 'react';

import ReactECharts from 'echarts-for-react';

import { BudgetMonth } from '@/src/components/Analytics/Usage/Packages/models';
import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import { formatMonthDay } from '@/src/components/Analytics/Usage/Packages/risk-chart-options';
import { buildDailySpendOptions } from '@/src/components/Analytics/Usage/Packages/spread-chart-options';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  daily: number[] | null;
  month: BudgetMonth;
}

const CHART_HEIGHT = 220;

const PackagesDailySpend: FC<Props> = ({ daily, month }) => {
  const t = useI18n();
  const colors = useChartColors();

  const options = useMemo(
    () =>
      buildDailySpendOptions(colors, daily ?? [], month.daysInMonth, {
        evenPace: t(AnalyticsPackagesI18nKey.DailyEvenPace),
        dayName: (dayIndex) => formatMonthDay(month, dayIndex),
      }),
    [colors, daily, month, t],
  );

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.DailyTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.DailySubtitle)}
      titleActions={<FieldCaveat hint={t(AnalyticsPackagesI18nKey.NoteDaily)} />}
      className="flex-[1_1_480px]"
    >
      {daily == null ? (
        <PackagesChartLoading height={CHART_HEIGHT} />
      ) : (
        <div className="relative flex-1" style={{ minHeight: CHART_HEIGHT }}>
          <div className="absolute inset-0">
            <ReactECharts
              option={options}
              style={{ height: '100%', width: '100%' }}
              opts={{ renderer: 'svg' }}
              notMerge
            />
          </div>
        </div>
      )}
    </DashboardCard>
  );
};

export default PackagesDailySpend;
