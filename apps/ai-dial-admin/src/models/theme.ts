import { fallbackDarkTheme } from '@/src/utils/themes/constant';

export interface ThemeConfiguration {
  themes: Theme[];
  images: ThemeImages;
}

export interface ThemeImages {
  'default-addon': string;
  'default-model': string;
  favicon: string;
  'admin-logo-light'?: string;
  'admin-logo-dark'?: string;
  'admin-favicon'?: string;
}

export interface Theme {
  id: string;
  displayName: string;
  colors: Record<string, string>;
  'app-logo': string;
}

/** Concrete colors of one theme, for consumers that cannot resolve CSS variables (canvas, Monaco). */
export type ThemePaletteKey = keyof typeof fallbackDarkTheme;
export type ThemePalette = Record<ThemePaletteKey, string>;

export interface ChartTextStyle {
  color: string;
  fontFamily?: string;
  fontSize?: number;
}

export interface ChartLineStyle {
  color: string;
}

export interface ChartAxisLine {
  show: boolean;
  lineStyle: ChartLineStyle;
}

export interface ChartAxisTick {
  show: boolean;
}

export interface ChartSplitLine {
  lineStyle: ChartLineStyle;
}

export interface ChartAxisTheme {
  axisLine: ChartAxisLine;
  axisTick: ChartAxisTick;
  axisLabel: ChartTextStyle;
  nameTextStyle: ChartTextStyle;
  splitLine: ChartSplitLine;
}

export interface ChartLegendTheme {
  textStyle: ChartTextStyle;
  pageTextStyle: ChartTextStyle;
  pageIconColor: string;
  pageIconInactiveColor: string;
}

export interface ChartTooltipAxisPointer {
  lineStyle: ChartLineStyle;
}

export interface ChartTooltipTheme {
  backgroundColor: string;
  borderWidth: number;
  padding: number[];
  textStyle: ChartTextStyle;
  extraCssText: string;
  axisPointer: ChartTooltipAxisPointer;
}

/** An ECharts theme object: the defaults every chart inherits unless its own option overrides them. */
export interface ChartTheme {
  color: string[];
  backgroundColor: string;
  textStyle: ChartTextStyle;
  categoryAxis: ChartAxisTheme;
  valueAxis: ChartAxisTheme;
  timeAxis: ChartAxisTheme;
  logAxis: ChartAxisTheme;
  legend: ChartLegendTheme;
  tooltip: ChartTooltipTheme;
}
