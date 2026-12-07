import { describe, expect, test } from 'vitest';

import { CHART_SERIES_COLOR_CYCLE } from '@/src/constants/analytics/query-builder-palette';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';
import { ChartTheme } from '@/src/models/theme';
import { buildChartTheme } from '@/src/utils/themes/build-chart-theme';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';

const FONT = '__Inter_abc, __Inter_Fallback_abc';

const axesOf = (theme: ChartTheme) => [theme.categoryAxis, theme.valueAxis, theme.timeAxis, theme.logAxis];

describe('buildChartTheme', () => {
  test.each([
    ['light', fallbackLightTheme],
    ['dark', fallbackDarkTheme],
  ])('colors series from the shared palette in its fixed order for the %s palette', (_, palette) => {
    expect(buildChartTheme(palette, FONT).color).toEqual(CHART_SERIES_COLOR_CYCLE);
  });

  test('returns a copy of the series palette, so a chart cannot mutate the shared list', () => {
    expect(buildChartTheme(fallbackDarkTheme, FONT).color).not.toBe(CHART_SERIES_COLOR_CYCLE);
  });

  test('gives each axis type its own object, so changing one axis leaves the others alone', () => {
    const axes = axesOf(buildChartTheme(fallbackDarkTheme, FONT));

    expect(new Set(axes).size).toBe(axes.length);
    expect(new Set(axes.map((axis) => axis.splitLine)).size).toBe(axes.length);
  });

  test('applies the given font family to the global text, every axis, the legend and the tooltip', () => {
    const theme = buildChartTheme(fallbackDarkTheme, FONT);

    expect(theme.textStyle.fontFamily).toBe(FONT);
    axesOf(theme).forEach((axis) => {
      expect(axis.axisLabel.fontFamily).toBe(FONT);
      expect(axis.nameTextStyle.fontFamily).toBe(FONT);
    });
    expect(theme.legend.textStyle.fontFamily).toBe(FONT);
    expect(theme.tooltip.textStyle.fontFamily).toBe(FONT);
  });

  test.each([
    ['light', fallbackLightTheme],
    ['dark', fallbackDarkTheme],
  ])('takes axis labels, grid lines and legend colors from the %s palette', (_, palette) => {
    const theme = buildChartTheme(palette, FONT);
    const gridLineColor = `${palette['text-primary']}12`;

    axesOf(theme).forEach((axis) => {
      expect(axis.axisLabel.color).toBe(palette['text-secondary']);
      expect(axis.nameTextStyle.color).toBe(palette['text-secondary']);
      expect(axis.splitLine.lineStyle.color).toBe(gridLineColor);
      expect(axis.axisLine.lineStyle.color).toBe(gridLineColor);
      expect(axis.axisTick.show).toBe(false);
    });
    expect(theme.legend.textStyle.color).toBe(palette['text-secondary']);
    expect(theme.legend.pageIconColor).toBe(palette['text-secondary']);
    expect(theme.legend.pageIconInactiveColor).toBe(palette['stroke-secondary']);
    expect(theme.tooltip.axisPointer.lineStyle.color).toBe(palette['text-secondary']);
  });

  test('keeps the light and dark outputs free of each other’s axis and legend colors', () => {
    const light = buildChartTheme(fallbackLightTheme, FONT);
    const dark = buildChartTheme(fallbackDarkTheme, FONT);

    expect(light.valueAxis.axisLabel.color).not.toBe(dark.valueAxis.axisLabel.color);
    expect(light.valueAxis.splitLine.lineStyle.color).not.toBe(dark.valueAxis.splitLine.lineStyle.color);
    expect(light.legend.pageIconInactiveColor).not.toBe(dark.legend.pageIconInactiveColor);
  });

  test('styles the tooltip like the app tooltip and leaves the chart background transparent', () => {
    const theme = buildChartTheme(fallbackLightTheme, FONT);

    expect(theme.backgroundColor).toBe('transparent');
    expect(theme.tooltip).toEqual(
      expect.objectContaining({
        backgroundColor: CHART_TOOLTIP_STYLE.backgroundColor,
        borderWidth: CHART_TOOLTIP_STYLE.borderWidth,
        extraCssText: CHART_TOOLTIP_STYLE.extraCssText,
      }),
    );
    expect(theme.tooltip.textStyle.color).toBe(CHART_TOOLTIP_STYLE.textStyle.color);
  });
});
