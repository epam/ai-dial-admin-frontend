import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BOARD_BUILDER_CONTRACT_VERSION } from '@/src/constants/analytics/board-builder';
import { WIDGET_VIEW_BY_CHART_TYPE } from '@/src/constants/analytics/dashboards';
import {
  BoardBuilderCurrentBoard,
  BoardBuilderPhase,
  BoardSummary,
  BoardWidgetView,
  BuildResult,
  PlannedWidget,
  ProposeResult,
} from '@/src/models/analytics/board-builder';
import { Dashboard, DashboardRequest, DashboardWidget } from '@/src/models/analytics/dashboard';
import { SavedQueryRelativeTime, SavedQueryTime, SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import { newDashboardRequest, toDashboardRequest } from '@/src/utils/analytics/dashboard-request';

export const toRelativeTime = (time?: SavedQueryTime): SavedQueryRelativeTime | undefined =>
  time?.mode === SavedQueryTimeMode.Relative ? time : undefined;

export const toCurrentBoard = (dashboard: Dashboard): BoardBuilderCurrentBoard => ({
  name: dashboard.name,
  description: dashboard.description,
  time: toRelativeTime(dashboard.time),
  compare: dashboard.compare ?? ComparePeriod.Off,
  widgets: dashboard.widgets,
});

const toBoardView = (widget: DashboardWidget): BoardWidgetView => {
  const chartType = widget.settings?.chart?.type;
  const view = widget.view ?? (chartType ? WIDGET_VIEW_BY_CHART_TYPE[chartType] : undefined);
  const boardViews: string[] = Object.values(BoardWidgetView);
  return view && boardViews.includes(view) ? (view as unknown as BoardWidgetView) : BoardWidgetView.Table;
};

export const toPlannedWidget = (widget: DashboardWidget): PlannedWidget => ({
  id: widget.id,
  sub_question: widget.title ?? widget.inline_query?.name ?? widget.id,
  view: toBoardView(widget),
  data: '',
  filter: '',
  sort: '',
  compare: '',
  lets_you_see: widget.description ?? '',
  title: widget.title ?? '',
  description: widget.description,
  inline_query: widget.inline_query,
  saved_query_id: widget.saved_query_id,
  row_limit: widget.row_limit,
  value_column: widget.value_column,
  change_direction: widget.change_direction,
  settings: widget.settings,
});

export const toBoardPlan = (dashboard: Dashboard): ProposeResult => ({
  contract_version: BOARD_BUILDER_CONTRACT_VERSION,
  phase: BoardBuilderPhase.Propose,
  summary: dashboard.description ?? '',
  not_split_by: [],
  widgets: [...dashboard.widgets]
    .sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x)
    .map(toPlannedWidget),
  dropped: [],
  changed: [],
});

export const toBoardDashboardRequest = (
  build: BuildResult,
  time: SavedQueryTime,
  compare: ComparePeriod,
  summary?: BoardSummary,
  stored?: Dashboard,
): DashboardRequest => {
  const base = stored ? toDashboardRequest(stored) : newDashboardRequest(summary?.name ?? '', summary?.description);
  return { ...base, time, compare, widgets: build.widgets };
};
