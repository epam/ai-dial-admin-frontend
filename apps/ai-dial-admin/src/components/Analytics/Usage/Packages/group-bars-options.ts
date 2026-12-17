import { EChartsOption } from 'echarts-for-react/src/types';

import { SpendGroupSeries } from '@/src/components/Analytics/Usage/Packages/models';
import { formatChartNumber } from '@/src/components/Analytics/Usage/utils/chart-options';
import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';

export interface GroupBarsLabels {
  dayName: (dayIndex: number) => string;
  value: (value: number) => string;
  total: string;
  evenPace?: string;
}

interface AxisParam {
  dataIndex: number;
  seriesIndex: number;
  marker: string;
}

export const GROUP_BARS_HEIGHT = 220;

const GROUP_STACK = 'groups';
const DAY_LABEL_SKIP = 1;

const sumByDay = (series: SpendGroupSeries[], days: number): number[] =>
  Array.from({ length: days }, (_, index) => series.reduce((total, group) => total + (group.daily[index] ?? 0), 0));

const buildEvenPaceLine = (colors: ChartColors, totals: number[], label: string) => {
  const average = totals.reduce((total, value) => total + value, 0) / totals.length;
  return {
    silent: true,
    symbol: 'none',
    label: { show: true, position: 'insideEndTop', formatter: label, color: colors.neutral },
    lineStyle: { color: colors.neutral, type: 'dashed', width: 1 },
    data: [{ yAxis: average }],
  };
};

export const buildGroupBarsOptions = (
  colors: ChartColors,
  series: SpendGroupSeries[],
  daysInMonth: number,
  labels: GroupBarsLabels,
): EChartsOption => {
  const days = Math.max(0, ...series.map((group) => group.daily.length));
  const totals = sumByDay(series, days);
  const lastIndex = series.length - 1;
  return {
    grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: Array.from({ length: daysInMonth }, (_, index) => String(index + 1)),
      axisTick: { show: false },
      axisLabel: { color: colors.neutral, fontSize: 13, interval: DAY_LABEL_SKIP },
    },
    yAxis: {
      type: 'value',
      axisLabel: { color: colors.neutral, fontSize: 13, formatter: (value: number) => formatChartNumber(value) },
      splitLine: { lineStyle: { color: `${colors.value}12` } },
    },
    tooltip: {
      ...CHART_TOOLTIP_STYLE,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: AxisParam[]) => {
        const dayIndex = params[0].dataIndex;
        if (dayIndex >= days) {
          return '';
        }
        const markerOf = new Map(params.map((param) => [param.seriesIndex, param.marker]));
        const lines = series.map(
          (group, index) => `${markerOf.get(index) ?? ''}${group.label}: ${labels.value(group.daily[dayIndex] ?? 0)}`,
        );
        const total = series.length > 1 ? [`${labels.total}: ${labels.value(totals[dayIndex])}`] : [];
        return [labels.dayName(dayIndex), ...lines, ...total].join('<br/>');
      },
    },
    animation: false,
    series: series.map((group, index) => ({
      type: 'bar',
      name: group.label,
      stack: GROUP_STACK,
      data: group.daily,
      itemStyle: {
        color: group.color,
        borderRadius: index === lastIndex ? [2, 2, 0, 0] : 0,
      },
      markLine:
        index === lastIndex && days > 0 && labels.evenPace != null
          ? buildEvenPaceLine(colors, totals, labels.evenPace)
          : undefined,
    })),
  };
};
