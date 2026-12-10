'use client';

import { FC, useMemo } from 'react';

import type { LineSeriesOption, TooltipComponentOption as TooltipOption } from 'echarts';
import ReactECharts from 'echarts-for-react';

import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import ChartLegend, { ChartLegendEntry } from '@/src/components/Analytics/Usage/Charts/ChartLegend';
import { LegendMarker } from '@/src/components/Analytics/Usage/models';
import { TIME_SERIES_MIN_HEIGHT } from '@/src/components/Analytics/Usage/constants';
import { CONSUMER_KINDS, CONSUMER_LABEL_KEY } from '@/src/components/Analytics/Usage/Packages/constants';
import { getKindColor } from '@/src/components/Analytics/Usage/Packages/kind-bars-options';
import { BudgetMonth, SpendPart } from '@/src/components/Analytics/Usage/Packages/models';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import { NamedSeries, buildSplitSeriesOptions } from '@/src/components/Analytics/Usage/utils/chart-options';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  spend: SpendPart | null;
  allocated: number | null;
  month: BudgetMonth;
}

interface CategoryAxis {
  axisLabel?: object;
}

interface AxisParam {
  value: number;
}

const PACE_SERIES = 'pace';
const ALLOCATED_SERIES = 'allocated';
const KIND_STACK = 'kinds';
const SPENT_FILL_OPACITY = 0.6;
const DAY_LABEL_SKIP = 1;
const GUIDE_OPACITY = 0.6;

const NO_SPEND: number[] = [];

const LEGEND_MARKER: Record<string, LegendMarker> = {
  [ALLOCATED_SERIES]: LegendMarker.Line,
  [PACE_SERIES]: LegendMarker.DashedLine,
};

const PackagesBurnUp: FC<Props> = ({ spend, allocated, month }) => {
  const t = useI18n();
  const colors = useChartColors();
  const { daysInMonth } = month;
  const cumulative = spend?.cumulative ?? NO_SPEND;
  const forecast = spend?.forecast ?? null;
  const cumulativeByKind = spend?.cumulativeByKind ?? null;

  const series = useMemo((): NamedSeries[] => {
    const days = Array.from({ length: daysInMonth }, (_, index) => index + 1);
    const todayIndex = cumulative.length - 1;
    const spentToday = cumulative[todayIndex] ?? 0;
    const pace =
      forecast == null || todayIndex < 0 || todayIndex >= daysInMonth - 1
        ? []
        : days.map((_, index) =>
            index < todayIndex
              ? Number.NaN
              : spentToday + ((forecast - spentToday) * (index - todayIndex)) / (daysInMonth - 1 - todayIndex),
          );
    return [
      ...(allocated != null
        ? [
            {
              id: ALLOCATED_SERIES,
              label: t(AnalyticsPackagesI18nKey.SeriesAllocated),
              color: colors.neutral,
              values: days.map(() => allocated),
            },
          ]
        : []),
      ...(pace.length > 0
        ? [
            {
              id: PACE_SERIES,
              label: t(AnalyticsPackagesI18nKey.SeriesPace),
              color: colors.neutral,
              values: pace,
            },
          ]
        : []),
      ...CONSUMER_KINDS.map((kind) => ({
        id: kind,
        label: t(CONSUMER_LABEL_KEY[kind]),
        color: getKindColor(colors, kind),
        values: cumulativeByKind?.[kind] ?? NO_SPEND,
      })),
    ];
  }, [allocated, colors, cumulative, cumulativeByKind, daysInMonth, forecast, t]);

  const tooltip = useMemo(() => {
    const base = buildSplitSeriesOptions(colors, [], series).tooltip as TooltipOption;
    const format = base.formatter as (params: AxisParam[]) => string;
    return {
      ...base,
      formatter: (params: AxisParam[]) => format(params.filter((param) => !Number.isNaN(param.value))),
    };
  }, [colors, series]);

  const options = useMemo(() => {
    const base = buildSplitSeriesOptions(
      colors,
      Array.from({ length: daysInMonth }, (_, index) => String(index + 1)),
      series,
    );
    const lines = (Array.isArray(base.series) ? base.series : []) as LineSeriesOption[];
    return {
      ...base,
      tooltip,
      xAxis: {
        ...(base.xAxis as CategoryAxis),
        axisLabel: { ...(base.xAxis as CategoryAxis).axisLabel, hideOverlap: false, interval: DAY_LABEL_SKIP },
      },
      series: lines.map((line, index) => {
        const { id, color } = series[index];
        if (CONSUMER_KINDS.some((kind) => kind === id)) {
          return {
            ...line,
            z: 3,
            stack: KIND_STACK,
            lineStyle: { width: 1, color },
            areaStyle: { color, opacity: SPENT_FILL_OPACITY },
          };
        }
        return {
          ...line,
          areaStyle: undefined,
          lineStyle: { width: 1, color, opacity: GUIDE_OPACITY, type: id === PACE_SERIES ? 'dashed' : 'solid' },
        };
      }),
    };
  }, [colors, daysInMonth, series, tooltip]);

  const toEntry = (entry: NamedSeries): ChartLegendEntry => ({
    id: entry.id,
    label: entry.label,
    color: entry.color,
    marker: LEGEND_MARKER[entry.id] ?? LegendMarker.Swatch,
  });
  const isGuide = (entry: NamedSeries): boolean => entry.id in LEGEND_MARKER;
  const legend = [...series.filter((entry) => !isGuide(entry)).map(toEntry), ...series.filter(isGuide).map(toEntry)];

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.BurnUpTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.BurnUpSubtitle)}
      titleActions={
        <FieldCaveat
          hint={`${t(AnalyticsPackagesI18nKey.NoteAllocation)} ${t(AnalyticsPackagesI18nKey.NoteFilters)}`}
        />
      }
      className="flex-[1_1_480px]"
    >
      {spend == null ? (
        <PackagesChartLoading height={TIME_SERIES_MIN_HEIGHT} />
      ) : (
        <>
          <div className="flex-1" style={{ height: TIME_SERIES_MIN_HEIGHT }}>
            <ReactECharts
              option={options}
              style={{ height: '100%', minHeight: TIME_SERIES_MIN_HEIGHT, width: '100%' }}
              opts={{ renderer: 'svg' }}
              notMerge
            />
          </div>
          <ChartLegend entries={legend} className="mt-3" />
        </>
      )}
    </DashboardCard>
  );
};

export default PackagesBurnUp;
