'use client';

import { FC, useMemo } from 'react';

import ReactECharts from 'echarts-for-react';

import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import ChartLegend, { ChartLegendEntry } from '@/src/components/Analytics/Usage/Charts/ChartLegend';
import { LegendMarker } from '@/src/components/Analytics/Usage/models';
import { CONSUMER_KINDS, CONSUMER_LABEL_KEY } from '@/src/components/Analytics/Usage/Packages/constants';
import {
  KIND_BARS_HEIGHT,
  buildKindBarsOptions,
  getKindColor,
} from '@/src/components/Analytics/Usage/Packages/kind-bars-options';
import { BudgetMonth, ConsumerKind } from '@/src/components/Analytics/Usage/Packages/models';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import { formatMonthDay } from '@/src/components/Analytics/Usage/Packages/utils';
import { formatGroupedMoney } from '@/src/components/Analytics/Usage/utils/format';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  dailyByKind: Record<ConsumerKind, number[]> | null;
  month: BudgetMonth;
}

const EVEN_PACE_ENTRY = 'even-pace';

const PackagesDailySpend: FC<Props> = ({ dailyByKind, month }) => {
  const t = useI18n();
  const colors = useChartColors();

  const options = useMemo(
    () =>
      dailyByKind == null
        ? null
        : buildKindBarsOptions(
            colors,
            dailyByKind,
            month.daysInMonth,
            {
              kindName: (kind) => t(CONSUMER_LABEL_KEY[kind]),
              dayName: (dayIndex) => formatMonthDay(month, dayIndex),
              value: formatGroupedMoney,
              total: t(AnalyticsPackagesI18nKey.KindTotal),
              evenPace: t(AnalyticsPackagesI18nKey.DailyEvenPace),
            },
            false,
          ),
    [colors, dailyByKind, month, t],
  );

  const legend: ChartLegendEntry[] = [
    ...CONSUMER_KINDS.map((kind) => ({
      id: kind,
      label: t(CONSUMER_LABEL_KEY[kind]),
      color: getKindColor(colors, kind),
    })),
    {
      id: EVEN_PACE_ENTRY,
      label: t(AnalyticsPackagesI18nKey.DailyEvenPace),
      color: colors.neutral,
      marker: LegendMarker.DashedLine,
    },
  ];

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.DailyTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.DailySubtitle)}
      titleActions={<FieldCaveat hint={t(AnalyticsPackagesI18nKey.NoteDaily)} />}
      className="flex-[1_1_480px]"
    >
      {options == null ? (
        <PackagesChartLoading height={KIND_BARS_HEIGHT} />
      ) : (
        <>
          <div className="relative flex-1" style={{ minHeight: KIND_BARS_HEIGHT }}>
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
