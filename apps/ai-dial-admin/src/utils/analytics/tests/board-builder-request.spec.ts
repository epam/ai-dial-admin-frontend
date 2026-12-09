import { describe, expect, test } from 'vitest';

import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BoardBuilderPhase, BoardForm, BoardWidgetView, BuildResult } from '@/src/models/analytics/board-builder';
import { Dashboard, DashboardVisibility, DashboardWidget, WidgetView } from '@/src/models/analytics/dashboard';
import { ChartType } from '@/src/models/analytics/query-builder';
import { SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import {
  toBoardDashboardRequest,
  toBoardPlan,
  toCurrentBoard,
  toPlannedWidget,
  toRelativeTime,
} from '@/src/utils/analytics/board-builder-request';

const WIDGET: DashboardWidget = {
  id: 'w1',
  inline_query: { name: 'Cost', sql: 'SELECT 1 AS cost FROM t', result_view: 'chart' as never },
  row_limit: 10,
  layout: { x: 0, y: 0, w: 6, h: 4 },
};

const BUILD: BuildResult = {
  contract_version: '1',
  phase: BoardBuilderPhase.Build,
  time: { mode: SavedQueryTimeMode.Relative, period: '30d' },
  compare: ComparePeriod.PreviousPeriod,
  widgets: [WIDGET],
  dropped: [],
  changed: [],
};

const STORED: Dashboard = {
  id: 'd1',
  name: 'Costs',
  description: 'Stored',
  visibility: DashboardVisibility.Public,
  time: { mode: SavedQueryTimeMode.Absolute, from: '2026-10-01T00:00:00Z', to: '2026-10-31T00:00:00Z' },
  widgets: [],
  generation: 4,
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-01T00:00:00Z',
  permissions: { write: true, publish: true },
};

const TIME = { mode: SavedQueryTimeMode.Relative, period: '7d' } as const;

describe('toRelativeTime', () => {
  test('keeps a relative time and drops an absolute one', () => {
    expect(toRelativeTime(TIME)).toEqual(TIME);
    expect(toRelativeTime(STORED.time)).toBeUndefined();
    expect(toRelativeTime(undefined)).toBeUndefined();
  });
});

describe('toCurrentBoard', () => {
  test('reads a saved dashboard as the current board, with compare Off when unset', () => {
    expect(toCurrentBoard(STORED)).toEqual({
      name: 'Costs',
      description: 'Stored',
      time: undefined,
      compare: ComparePeriod.Off,
      widgets: [],
    });
  });
});

describe('toPlannedWidget', () => {
  test('reads a stored chart widget as a plan card with its query and settings kept', () => {
    const widget = {
      ...WIDGET,
      title: 'Cost by model',
      description: 'Ranked',
      settings: { chart: { type: ChartType.Bar } },
    };
    expect(toPlannedWidget(widget)).toMatchObject({
      id: 'w1',
      sub_question: 'Cost by model',
      title: 'Cost by model',
      lets_you_see: 'Ranked',
      view: BoardWidgetView.BarChart,
      inline_query: WIDGET.inline_query,
      settings: widget.settings,
    });
  });

  test('keeps a stored view, falls back to a table for one the builder has no view for, and keeps a saved query', () => {
    expect(toPlannedWidget({ ...WIDGET, view: WidgetView.SingleValue }).view).toBe(BoardWidgetView.SingleValue);
    expect(toPlannedWidget({ ...WIDGET, view: WidgetView.Heatmap }).view).toBe(BoardWidgetView.Table);
    const saved = toPlannedWidget({ id: 'w2', saved_query_id: 'q1', row_limit: 5, layout: WIDGET.layout });
    expect(saved).toMatchObject({ sub_question: 'w2', saved_query_id: 'q1', inline_query: undefined });
  });
});

describe('toBoardPlan', () => {
  test('reads a saved dashboard as a plan in reading order, summarised by its description', () => {
    const lower = { ...WIDGET, id: 'w2', layout: { x: 0, y: 4, w: 6, h: 4 } };
    const right = { ...WIDGET, id: 'w3', layout: { x: 6, y: 0, w: 6, h: 4 } };
    const plan = toBoardPlan({ ...STORED, widgets: [lower, right, WIDGET] });
    expect(plan.phase).toBe(BoardBuilderPhase.Propose);
    expect(plan.summary).toBe('Stored');
    expect(plan.widgets.map(({ id }) => id)).toEqual(['w1', 'w3', 'w2']);
    expect(plan.dropped).toEqual([]);
  });
});

describe('toBoardDashboardRequest', () => {
  test('builds a new private dashboard from the summary, the header time and the built widgets', () => {
    const summary = { name: 'LLM costs', description: 'By model', form: BoardForm.Drivers };
    expect(toBoardDashboardRequest(BUILD, TIME, ComparePeriod.PreviousMonth, summary)).toEqual({
      name: 'LLM costs',
      description: 'By model',
      visibility: DashboardVisibility.Private,
      time: TIME,
      compare: ComparePeriod.PreviousMonth,
      widgets: [WIDGET],
    });
  });

  test('keeps the stored name, description and visibility when updating a saved dashboard', () => {
    expect(toBoardDashboardRequest(BUILD, TIME, ComparePeriod.Off, undefined, STORED)).toEqual({
      name: 'Costs',
      description: 'Stored',
      visibility: DashboardVisibility.Public,
      time: TIME,
      compare: ComparePeriod.Off,
      widgets: [WIDGET],
    });
  });
});
