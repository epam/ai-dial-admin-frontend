import { EChartsOption } from 'echarts-for-react/src/types';

import { BudgetMonth, HolderPoint, PlacedPoint, RiskLevel } from '@/src/components/Analytics/Usage/Packages/models';
import { formatGroupedMoney, formatPercent } from '@/src/components/Analytics/Usage/utils/format';
import { getSliceColor } from '@/src/components/Analytics/Usage/utils/chart-options';
import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';

export interface RiskChartLabels {
  axis: string;
  today: string;
  budget: string;
  limit: string;
  spent: string;
  forecast: string;
  ranOut: string;
  runsOut: string;
  filterShare: string;
  packageName: (label: string) => string;
}

export const RISK_CHART_HEIGHT = 190;

const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_TICK = 5;
const MIN_LEVELS = 10;
const DOT_SIZE = 12;
const MIN_DOT_SIZE = 4;
const GRID = { left: 16, right: 16, top: 24, bottom: 48 };

export const getRiskColor = (colors: ChartColors, risk: RiskLevel): string => {
  const byRisk: Record<RiskLevel, string> = {
    [RiskLevel.Out]: colors.error,
    [RiskLevel.Ahead]: getSliceColor(colors, 4, false),
    [RiskLevel.Room]: colors.success,
  };
  return byRisk[risk];
};

export const formatMonthDay = (month: BudgetMonth, day: number): string =>
  new Date(month.startMs + Math.floor(day) * DAY_MS).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

export const getShortPoints = (points: HolderPoint[]): HolderPoint[] =>
  points
    .filter((point) => point.risk !== RiskLevel.Room && point.runOutDay != null)
    .sort((left, right) => (left.runOutDay ?? 0) - (right.runOutDay ?? 0));

export const getNextPoint = (points: HolderPoint[]): HolderPoint | undefined =>
  getShortPoints(points).find((point) => point.risk === RiskLevel.Ahead);

export const placePoints = (points: HolderPoint[], daysInMonth: number): PlacedPoint[] => {
  const perDay = new Map<number, number>();
  return getShortPoints(points).map((point) => {
    const day = Math.min(Math.floor(point.runOutDay ?? 0), daysInMonth - 1);
    const level = perDay.get(day) ?? 0;
    perDay.set(day, level + 1);
    return { point, day, level };
  });
};

const tooltipText = (point: HolderPoint, month: BudgetMonth, labels: RiskChartLabels): string =>
  [
    `<b>${point.name}</b>`,
    `${labels.budget}: ${point.grantName} · ${labels.packageName(point.packageLabel)}`,
    `${labels.limit}: ${formatGroupedMoney(point.limit)}`,
    `${labels.spent}: ${formatGroupedMoney(point.spent)} (${formatPercent(point.usedShare, 0)})`,
    ...(point.forecast != null && point.forecastShare != null
      ? [`${labels.forecast}: ${formatGroupedMoney(point.forecast)} (${formatPercent(point.forecastShare, 0)})`]
      : []),
    ...(point.pickedShare != null ? [`${labels.filterShare}: ${formatPercent(point.pickedShare, 0)}`] : []),
    point.risk === RiskLevel.Out ? labels.ranOut : `${labels.runsOut}: ${formatMonthDay(month, point.runOutDay ?? 0)}`,
  ].join('<br/>');

export const buildRiskChartOptions = (
  colors: ChartColors,
  points: HolderPoint[],
  month: BudgetMonth,
  todayDay: number | null,
  labels: RiskChartLabels,
): EChartsOption => {
  const { daysInMonth } = month;
  const placed = placePoints(points, daysInMonth);
  const levels = Math.max(MIN_LEVELS, ...placed.map((item) => item.level + 1));
  const levelHeight = (RISK_CHART_HEIGHT - GRID.top - GRID.bottom) / levels;
  const dotSize = Math.min(DOT_SIZE, Math.max(MIN_DOT_SIZE, Math.floor(levelHeight) - 3));
  return {
    grid: GRID,
    xAxis: {
      type: 'value',
      min: 0,
      max: daysInMonth,
      interval: DAY_TICK,
      name: labels.axis,
      nameLocation: 'middle',
      nameGap: 30,
      nameTextStyle: { color: colors.neutral },
      axisLabel: {
        color: colors.neutral,
        fontSize: 13,
        formatter: (day: number) => (day < daysInMonth ? String(day + 1) : ''),
      },
      splitLine: { show: false },
    },
    yAxis: { type: 'value', show: false, min: 0, max: levels },
    tooltip: {
      ...CHART_TOOLTIP_STYLE,
      trigger: 'item',
      formatter: (param: { dataIndex: number }) => tooltipText(placed[param.dataIndex].point, month, labels),
    },
    animation: false,
    series: [
      {
        type: 'scatter',
        symbolSize: dotSize,
        data: placed.map((item) => ({
          value: [item.day + 0.5, item.level + 0.5],
          itemStyle: { color: getRiskColor(colors, item.point.risk) },
        })),
        markLine:
          todayDay == null
            ? undefined
            : {
                silent: true,
                symbol: 'none',
                label: { show: true, position: 'end', formatter: labels.today, color: colors.neutral },
                lineStyle: { color: colors.neutral, type: 'dashed', width: 1 },
                data: [{ xAxis: todayDay }],
              },
      },
    ],
  };
};
