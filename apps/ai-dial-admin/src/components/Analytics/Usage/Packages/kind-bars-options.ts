import { EChartsOption } from 'echarts-for-react/src/types';

import { CONSUMER_KINDS } from '@/src/components/Analytics/Usage/Packages/constants';
import { ConsumerKind } from '@/src/components/Analytics/Usage/Packages/models';
import { formatChartNumber, getSliceColor } from '@/src/components/Analytics/Usage/utils/chart-options';
import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';

export interface KindBarsLabels {
  kindName: (kind: ConsumerKind) => string;
  dayName: (dayIndex: number) => string;
  value: (value: number) => string;
  total: string;
  evenPace?: string;
}

interface AxisParam {
  dataIndex: number;
}

export const KIND_BARS_HEIGHT = 220;

const KIND_STACK = 'kinds';
const DAY_LABEL_SKIP = 1;

export const getKindColor = (colors: ChartColors, kind: ConsumerKind): string =>
  getSliceColor(colors, CONSUMER_KINDS.indexOf(kind) + 1, false);

const sumByDay = (byKind: Record<ConsumerKind, number[]>, daysInMonth: number): number[] =>
  Array.from({ length: daysInMonth }, (_, index) =>
    CONSUMER_KINDS.reduce((total, kind) => total + (byKind[kind][index] ?? 0), 0),
  );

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

export const buildKindBarsOptions = (
  colors: ChartColors,
  byKind: Record<ConsumerKind, number[]>,
  daysInMonth: number,
  labels: KindBarsLabels,
  isWhole: boolean,
): EChartsOption => {
  const days = Math.max(...CONSUMER_KINDS.map((kind) => byKind[kind].length));
  const totals = sumByDay(byKind, days);
  const lastKind = CONSUMER_KINDS[CONSUMER_KINDS.length - 1];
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
      minInterval: isWhole ? 1 : undefined,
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
        const lines = CONSUMER_KINDS.map(
          (kind) => `${labels.kindName(kind)}: ${labels.value(byKind[kind][dayIndex] ?? 0)}`,
        );
        return [labels.dayName(dayIndex), ...lines, `${labels.total}: ${labels.value(totals[dayIndex])}`].join('<br/>');
      },
    },
    animation: false,
    series: CONSUMER_KINDS.map((kind) => ({
      type: 'bar',
      name: labels.kindName(kind),
      stack: KIND_STACK,
      data: byKind[kind],
      itemStyle: {
        color: getKindColor(colors, kind),
        borderRadius: kind === lastKind ? [2, 2, 0, 0] : 0,
      },
      markLine:
        kind === lastKind && labels.evenPace != null && days > 0
          ? buildEvenPaceLine(colors, totals, labels.evenPace)
          : undefined,
    })),
  };
};
