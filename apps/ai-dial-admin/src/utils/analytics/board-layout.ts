import { omit } from 'lodash';

import {
  CHART_TYPE_BY_WIDGET_VIEW,
  DASHBOARD_GRID_COLUMNS,
  SINGLE_VALUE_WIDGET_SIZE,
  WIDGET_SIZE_DIMENSIONS,
} from '@/src/constants/analytics/dashboards';
import { DashboardWidget, WidgetSize, WidgetView } from '@/src/models/analytics/dashboard';

const SINGLE_VALUES_PER_ROW = DASHBOARD_GRID_COLUMNS / WIDGET_SIZE_DIMENSIONS[SINGLE_VALUE_WIDGET_SIZE].w;
const SINGLE_VALUES_PER_BLOCK_ROW = SINGLE_VALUES_PER_ROW / 2;

const place = (widget: DashboardWidget, x: number, y: number, size: WidgetSize): DashboardWidget => ({
  ...widget,
  layout: { x, y, ...WIDGET_SIZE_DIMENSIONS[size] },
});

const rowSizes = (count: number): WidgetSize[] =>
  count === 1 ? [WidgetSize.Large] : [WidgetSize.Medium, WidgetSize.Medium];

const placeRow = (widgets: DashboardWidget[], sizes: WidgetSize[], y: number): DashboardWidget[] => {
  let x = 0;
  return widgets.map((widget, index) => {
    const placed = place(widget, x, y, sizes[index]);
    x += placed.layout.w;
    return placed;
  });
};

const rowHeight = (widgets: DashboardWidget[]): number => Math.max(...widgets.map(({ layout }) => layout.h));

const packCharts = (charts: DashboardWidget[], y: number): DashboardWidget[] => {
  const placed: DashboardWidget[] = [];
  let top = y;
  let rest = charts;
  while (rest.length) {
    const count = Math.min(rest.length, 2);
    const row = placeRow(rest.slice(0, count), rowSizes(count), top);
    placed.push(...row);
    top += rowHeight(row);
    rest = rest.slice(count);
  }
  return placed;
};

/**
 * Lays a built board out on the dashboard grid with the sizes the dashboard offers and as few holes as they
 * allow: single values in full rows of four, a remainder as a two-wide block beside a Medium chart, charts two
 * Medium to a row (one left over goes Large; Small is too narrow for axis labels), tables Large on their own rows.
 */
export const packBoardLayout = (widgets: DashboardWidget[]): DashboardWidget[] => {
  const singles = widgets.filter((widget) => widget.view === WidgetView.SingleValue);
  const tables = widgets.filter((widget) => widget.view === WidgetView.Table);
  const charts = widgets.filter((widget) => !singles.includes(widget) && !tables.includes(widget));
  const placed: DashboardWidget[] = [];
  let y = 0;

  const fullRows = Math.floor(singles.length / SINGLE_VALUES_PER_ROW) * SINGLE_VALUES_PER_ROW;
  singles.slice(0, fullRows).forEach((widget, index) => {
    const column = index % SINGLE_VALUES_PER_ROW;
    const row = Math.floor(index / SINGLE_VALUES_PER_ROW);
    placed.push(
      place(widget, column * WIDGET_SIZE_DIMENSIONS[SINGLE_VALUE_WIDGET_SIZE].w, y + row * 2, SINGLE_VALUE_WIDGET_SIZE),
    );
  });
  y = placed.length ? Math.max(...placed.map(({ layout }) => layout.y + layout.h)) : 0;

  const remainder = singles.slice(fullRows);
  let restCharts = charts;
  if (remainder.length) {
    const { w, h } = WIDGET_SIZE_DIMENSIONS[SINGLE_VALUE_WIDGET_SIZE];
    remainder.forEach((widget, index) => {
      const x = (index % SINGLE_VALUES_PER_BLOCK_ROW) * w;
      placed.push(place(widget, x, y + Math.floor(index / SINGLE_VALUES_PER_BLOCK_ROW) * h, SINGLE_VALUE_WIDGET_SIZE));
    });
    const blockHeight = Math.ceil(remainder.length / SINGLE_VALUES_PER_BLOCK_ROW) * h;
    if (charts.length) {
      placed.push(place(charts[0], DASHBOARD_GRID_COLUMNS / 2, y, WidgetSize.Medium));
      restCharts = charts.slice(1);
    }
    y += Math.max(blockHeight, charts.length ? WIDGET_SIZE_DIMENSIONS[WidgetSize.Medium].h : 0);
  }

  const packedCharts = packCharts(restCharts, y);
  placed.push(...packedCharts);
  y = packedCharts.length ? Math.max(...packedCharts.map(({ layout }) => layout.y + layout.h)) : y;

  tables.forEach((widget) => {
    placed.push(place(widget, 0, y, WidgetSize.Large));
    y += WIDGET_SIZE_DIMENSIONS[WidgetSize.Large].h;
  });

  const order = new Map(widgets.map((widget, index) => [widget.id, index]));
  return placed.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
};

/** A widget as the dashboards service stores it: a chart view lives in `settings.chart`, never in `view`. */
export const toStoredBoardWidget = (widget: DashboardWidget): DashboardWidget => {
  const chartType = widget.view ? CHART_TYPE_BY_WIDGET_VIEW[widget.view] : undefined;
  if (!chartType) return widget;
  return { ...omit(widget, 'view'), settings: { ...widget.settings, chart: { type: chartType } } };
};
