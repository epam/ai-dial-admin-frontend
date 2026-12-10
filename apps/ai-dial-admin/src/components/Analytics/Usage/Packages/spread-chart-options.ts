import { EChartsOption } from 'echarts-for-react/src/types';

import { getSliceColor } from '@/src/components/Analytics/Usage/utils/chart-options';
import { LimitUseBand, LimitUseBucket } from '@/src/components/Analytics/Usage/Packages/models';
import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';

export interface LimitUseLabels {
  bandName: (band: LimitUseBand) => string;
  count: (count: number) => string;
}

interface AxisParam {
  dataIndex: number;
}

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
