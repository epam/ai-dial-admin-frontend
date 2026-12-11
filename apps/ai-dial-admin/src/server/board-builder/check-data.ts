import { analyticsDataApi } from '@/src/app/api/api';
import { Token } from '@/src/models/auth';
import { BoardCheckFailure, BoardCheckRule } from '@/src/models/analytics/board-builder';
import { DashboardWidget, WidgetQueryKind } from '@/src/models/analytics/dashboard';
import { StructuredQueryResult } from '@/src/models/analytics/query';
import { QueryRequestKind } from '@/src/models/analytics/query-builder';
import { ServerActionResponse } from '@/src/models/server-action';
import { buildWidgetRunRequest } from '@/src/utils/analytics/dashboard-widget-query';
import { getTimeRangeById } from '@/src/utils/time-filter/get-time-range-id';

const dataFailure = (widget: DashboardWidget, detail: string): BoardCheckFailure => ({
  target: `widget:${widget.id}`,
  rule: BoardCheckRule.Data,
  detail,
});

const checkRun = (
  widget: DashboardWidget,
  run: ServerActionResponse<StructuredQueryResult>,
  emptyDetail: string,
): BoardCheckFailure | null => {
  if (!run.success || !run.response) {
    return dataFailure(widget, `The query failed: ${run.errorMessage ?? run.errorHeader ?? 'no details'}.`);
  }
  return run.response.rows.length ? null : dataFailure(widget, emptyDetail);
};

export const checkWidgetData = async (
  widget: DashboardWidget,
  period: string,
  token: Token,
  signal: AbortSignal,
): Promise<BoardCheckFailure | null> => {
  const inlineQuery = widget.inline_query;
  if (!inlineQuery && widget.saved_query_id) return null;
  if (!inlineQuery?.sql) return dataFailure(widget, 'The widget has no SQL to run.');

  const translated = await analyticsDataApi.translateSqlAction(inlineQuery.sql, token);
  if (!translated.success || !translated.response) {
    const compositeRun = await analyticsDataApi.executeSqlAction(inlineQuery.sql, token, signal);
    return checkRun(widget, compositeRun, 'The query returned no data.');
  }
  const { query } = translated.response;

  const schema = await analyticsDataApi.getEntitySchema(query.entity, token);
  if (!schema.success || !schema.response) {
    return dataFailure(widget, `The entity "${query.entity}" could not be read.`);
  }

  const request = buildWidgetRunRequest(
    { kind: WidgetQueryKind.Structured, savedQuery: inlineQuery, query, fields: schema.response.fields },
    widget.row_limit,
    getTimeRangeById(period),
    period,
  );
  if (request?.kind !== QueryRequestKind.Structured) {
    return dataFailure(widget, 'The query could not be bound to the board period.');
  }

  const run = await analyticsDataApi.executeAction(request.query, token, signal);
  return checkRun(widget, run, 'The query returned no data for the board period.');
};
