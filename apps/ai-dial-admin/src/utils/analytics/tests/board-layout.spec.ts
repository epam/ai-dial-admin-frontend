import { describe, expect, test } from 'vitest';

import { DashboardWidget, WidgetView } from '@/src/models/analytics/dashboard';
import { ChartType } from '@/src/models/analytics/query-builder';
import { packBoardLayout, toStoredBoardWidget } from '@/src/utils/analytics/board-layout';

const widget = (id: string, view: WidgetView): DashboardWidget => ({
  id,
  view,
  row_limit: 10,
  layout: { x: 0, y: 0, w: 6, h: 4 },
});

const layouts = (widgets: DashboardWidget[]) =>
  Object.fromEntries(packBoardLayout(widgets).map(({ id, layout }) => [id, layout]));

describe('packBoardLayout', () => {
  test('fills a row with four single values and pairs two charts below', () => {
    expect(
      layouts([
        widget('s1', WidgetView.SingleValue),
        widget('s2', WidgetView.SingleValue),
        widget('s3', WidgetView.SingleValue),
        widget('s4', WidgetView.SingleValue),
        widget('c1', WidgetView.BarChart),
        widget('c2', WidgetView.LineChart),
      ]),
    ).toEqual({
      s1: { x: 0, y: 0, w: 3, h: 2 },
      s2: { x: 3, y: 0, w: 3, h: 2 },
      s3: { x: 6, y: 0, w: 3, h: 2 },
      s4: { x: 9, y: 0, w: 3, h: 2 },
      c1: { x: 0, y: 2, w: 6, h: 4 },
      c2: { x: 6, y: 2, w: 6, h: 4 },
    });
  });

  test('puts two single values in a block beside a Medium chart and a lone chart full width', () => {
    expect(
      layouts([
        widget('s1', WidgetView.SingleValue),
        widget('s2', WidgetView.SingleValue),
        widget('c1', WidgetView.BarChart),
        widget('c2', WidgetView.BarChart),
      ]),
    ).toEqual({
      s1: { x: 0, y: 0, w: 3, h: 2 },
      s2: { x: 3, y: 0, w: 3, h: 2 },
      c1: { x: 6, y: 0, w: 6, h: 4 },
      c2: { x: 0, y: 4, w: 12, h: 4 },
    });
  });

  test('lays three charts out as two Medium and one Large, with a table full width below', () => {
    expect(
      layouts([
        widget('c1', WidgetView.BarChart),
        widget('t1', WidgetView.Table),
        widget('c2', WidgetView.Share),
        widget('c3', WidgetView.LineChart),
      ]),
    ).toEqual({
      c1: { x: 0, y: 0, w: 6, h: 4 },
      c2: { x: 6, y: 0, w: 6, h: 4 },
      c3: { x: 0, y: 4, w: 12, h: 4 },
      t1: { x: 0, y: 8, w: 12, h: 4 },
    });
  });

  test('keeps the input order and returns nothing for an empty board', () => {
    expect(
      packBoardLayout([widget('c1', WidgetView.BarChart), widget('s1', WidgetView.SingleValue)]).map(({ id }) => id),
    ).toEqual(['c1', 's1']);
    expect(packBoardLayout([])).toEqual([]);
  });
});

describe('toStoredBoardWidget', () => {
  test('moves a chart view into settings.chart and drops the view', () => {
    const stored = toStoredBoardWidget({ ...widget('c1', WidgetView.BarChart), settings: { currency: 'USD' } });
    expect(stored.view).toBeUndefined();
    expect(stored.settings).toEqual({ currency: 'USD', chart: { type: ChartType.Bar } });
  });

  test('keeps a view the service stores as it is', () => {
    const single = widget('s1', WidgetView.SingleValue);
    expect(toStoredBoardWidget(single)).toBe(single);
  });
});
