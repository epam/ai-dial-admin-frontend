import { CHART_SERIES_COLOR_CYCLE } from '@/src/constants/analytics/query-builder-palette';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';
import { ChartAxisTheme, ChartTheme, ThemePalette } from '@/src/models/theme';

const CHART_FONT_SIZE = 12;

const buildAxisTheme = (palette: ThemePalette, fontFamily: string): ChartAxisTheme => {
  const gridLineColor = `${palette['text-primary']}12`;
  const labelStyle = { color: palette['text-secondary'], fontFamily, fontSize: CHART_FONT_SIZE };
  return {
    axisLine: { show: true, lineStyle: { color: gridLineColor } },
    axisTick: { show: false },
    axisLabel: labelStyle,
    nameTextStyle: labelStyle,
    splitLine: { lineStyle: { color: gridLineColor } },
  };
};

export const buildChartTheme = (palette: ThemePalette, fontFamily: string): ChartTheme => {
  const secondaryText = { color: palette['text-secondary'], fontFamily, fontSize: CHART_FONT_SIZE };
  return {
    color: [...CHART_SERIES_COLOR_CYCLE],
    backgroundColor: 'transparent',
    textStyle: secondaryText,
    categoryAxis: buildAxisTheme(palette, fontFamily),
    valueAxis: buildAxisTheme(palette, fontFamily),
    timeAxis: buildAxisTheme(palette, fontFamily),
    logAxis: buildAxisTheme(palette, fontFamily),
    legend: {
      textStyle: secondaryText,
      pageTextStyle: secondaryText,
      pageIconColor: palette['text-secondary'],
      pageIconInactiveColor: palette['stroke-secondary'],
    },
    tooltip: {
      ...CHART_TOOLTIP_STYLE,
      textStyle: { ...CHART_TOOLTIP_STYLE.textStyle, fontFamily },
      axisPointer: { lineStyle: { color: palette['text-secondary'] } },
    },
  };
};
