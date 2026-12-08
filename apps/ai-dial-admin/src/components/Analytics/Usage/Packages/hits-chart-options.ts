import { EChartsOption } from 'echarts-for-react/src/types';

import { BudgetMonth } from '@/src/components/Analytics/Usage/Packages/models';
import { formatMonthDay } from '@/src/components/Analytics/Usage/Packages/utils';
import { formatGroupedNumber } from '@/src/components/Analytics/Usage/utils/format';
import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';

export interface HitsChartLabels {
  count: (count: string) => string;
}

interface AxisParam {
  dataIndex: number;
}

export const HITS_CHART_HEIGHT = 220;

const DAY_LABEL_SKIP = 1;

export const buildHitsChartOptions = (
  colors: ChartColors,
  hits: number[],
  month: BudgetMonth,
  labels: HitsChartLabels,
): EChartsOption => ({
  grid: { left: 8, right: 16, top: 28, bottom: 8, containLabel: true },
  xAxis: {
    type: 'category',
    data: hits.map((_, index) => String(index + 1)),
    axisTick: { show: false },
    axisLabel: { color: colors.neutral, fontSize: 13, interval: DAY_LABEL_SKIP },
  },
  yAxis: {
    type: 'value',
    minInterval: 1,
    axisLabel: { color: colors.neutral, fontSize: 13 },
    splitLine: { lineStyle: { color: `${colors.value}12` } },
  },
  tooltip: {
    ...CHART_TOOLTIP_STYLE,
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    formatter: (params: AxisParam[]) => {
      const dayIndex = params[0].dataIndex;
      return `${formatMonthDay(month, dayIndex)}<br/>${labels.count(formatGroupedNumber(hits[dayIndex]))}`;
    },
  },
  animation: false,
  series: [{ type: 'bar', data: hits, itemStyle: { color: colors.error, borderRadius: [2, 2, 0, 0] } }],
});
