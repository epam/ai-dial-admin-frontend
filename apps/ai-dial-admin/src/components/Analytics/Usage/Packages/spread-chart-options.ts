import { EChartsOption } from 'echarts-for-react/src/types';

import { formatChartNumber, getSliceColor } from '@/src/components/Analytics/Usage/utils/chart-options';
import { formatGroupedMoney } from '@/src/components/Analytics/Usage/utils/format';
import { LimitUseBand, LimitUseBucket } from '@/src/components/Analytics/Usage/Packages/models';
import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';

export interface LimitUseLabels {
  bandName: (band: LimitUseBand) => string;
  count: (count: number) => string;
}

export interface DailySpendLabels {
  evenPace: string;
  dayName: (dayIndex: number) => string;
}

interface AxisParam {
  dataIndex: number;
}

const DAY_LABEL_SKIP = 1;

const buildAxisLabel = (colors: ChartColors) => ({ color: colors.neutral, fontSize: 13 });

const buildTooltip = (formatter: (params: AxisParam[]) => string) => ({
  ...CHART_TOOLTIP_STYLE,
  trigger: 'axis',
  axisPointer: { type: 'shadow' },
  formatter,
});

export const buildLimitUseOptions = (
  colors: ChartColors,
  buckets: LimitUseBucket[],
  labels: LimitUseLabels,
): EChartsOption => ({
  grid: { left: 8, right: 8, top: 28, bottom: 8, containLabel: true },
  xAxis: {
    type: 'category',
    data: buckets.map((bucket) => labels.bandName(bucket.band)),
    axisTick: { show: false },
    axisLabel: { ...buildAxisLabel(colors), interval: 0 },
  },
  yAxis: { type: 'value', show: false },
  tooltip: buildTooltip((params) => {
    const bucket = buckets[params[0].dataIndex];
    return `${labels.bandName(bucket.band)}<br/>${labels.count(bucket.count)}`;
  }),
  animation: false,
  series: [
    {
      type: 'bar',
      barWidth: '60%',
      label: { show: true, position: 'top', color: colors.value, fontSize: 13 },
      data: buckets.map((bucket) => ({
        value: bucket.count,
        itemStyle: {
          color: bucket.band === LimitUseBand.Over100 ? getSliceColor(colors, 4, false) : colors.accent,
          borderRadius: [3, 3, 0, 0],
        },
      })),
    },
  ],
});

export const buildDailySpendOptions = (
  colors: ChartColors,
  daily: number[],
  daysInMonth: number,
  labels: DailySpendLabels,
): EChartsOption => {
  const average = daily.length > 0 ? daily.reduce((total, value) => total + value, 0) / daily.length : 0;
  return {
    grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: Array.from({ length: daysInMonth }, (_, index) => String(index + 1)),
      axisTick: { show: false },
      axisLabel: { ...buildAxisLabel(colors), interval: DAY_LABEL_SKIP },
    },
    yAxis: {
      type: 'value',
      axisLabel: { ...buildAxisLabel(colors), formatter: (value: number) => formatChartNumber(value) },
      splitLine: { lineStyle: { color: `${colors.value}12` } },
    },
    tooltip: buildTooltip((params) => {
      const dayIndex = params[0].dataIndex;
      return dayIndex < daily.length ? `${labels.dayName(dayIndex)}<br/>${formatGroupedMoney(daily[dayIndex])}` : '';
    }),
    animation: false,
    series: [
      {
        type: 'bar',
        data: daily,
        itemStyle: { color: colors.accent, borderRadius: [2, 2, 0, 0] },
        markLine:
          daily.length === 0
            ? undefined
            : {
                silent: true,
                symbol: 'none',
                label: { show: true, position: 'insideEndTop', formatter: labels.evenPace, color: colors.neutral },
                lineStyle: { color: colors.neutral, type: 'dashed', width: 1 },
                data: [{ yAxis: average }],
              },
      },
    ],
  };
};
