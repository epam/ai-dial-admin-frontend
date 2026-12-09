import { beforeEach, describe, expect, test, vi } from 'vitest';

import { analyticsDataApi } from '@/src/app/api/api';
import { BoardCheckRule } from '@/src/models/analytics/board-builder';
import { DashboardWidget, WidgetView } from '@/src/models/analytics/dashboard';
import { QueryResultView } from '@/src/models/analytics/query-builder';
import { checkWidgetData } from '@/src/server/board-builder/check-data';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

vi.mock('@/src/app/api/api', () => ({
  analyticsDataApi: { translateSqlAction: vi.fn(), getEntitySchema: vi.fn(), executeAction: vi.fn() },
}));

const WIDGET: DashboardWidget = {
  id: 'w2',
  title: 'Cost by model',
  inline_query: {
    name: 'Cost by model',
    sql: 'SELECT deployment AS model FROM dial_usage_log',
    result_view: QueryResultView.Chart,
  },
  view: WidgetView.BarChart,
  row_limit: 10,
  layout: { x: 0, y: 0, w: 6, h: 4 },
};

const QUERY = { entity: 'dial_usage_log' } as never;
const signal = new AbortController().signal;

describe('checkWidgetData', () => {
  beforeEach(() => {
    vi.mocked(analyticsDataApi.translateSqlAction).mockResolvedValue({ success: true, response: { query: QUERY } });
    vi.mocked(analyticsDataApi.getEntitySchema).mockResolvedValue({
      success: true,
      response: { fields: [{ name: 'request_time', type: 'timestamp' }] } as never,
    });
    vi.mocked(analyticsDataApi.executeAction).mockResolvedValue({
      success: true,
      response: { rows: [{ model: 'a' }] },
    });
  });

  test('passes a widget whose query translates and returns rows, running it with the row limit and the token', async () => {
    expect(await checkWidgetData(WIDGET, '30d', TOKEN_MOCK, signal)).toBeNull();
    expect(analyticsDataApi.translateSqlAction).toHaveBeenCalledWith(WIDGET.inline_query?.sql, TOKEN_MOCK);
    expect(analyticsDataApi.executeAction).toHaveBeenCalledWith(
      expect.objectContaining({ entity: 'dial_usage_log', page: expect.objectContaining({ limit: 10 }) }),
      TOKEN_MOCK,
      signal,
    );
  });

  test('fails a widget whose SQL does not translate', async () => {
    vi.mocked(analyticsDataApi.translateSqlAction).mockResolvedValue({ success: false, status: 400 });
    expect(await checkWidgetData(WIDGET, '30d', TOKEN_MOCK, signal)).toEqual({
      target: 'widget:w2',
      rule: BoardCheckRule.Data,
      detail:
        "The SQL does not translate to a single structured query, so it cannot follow the board's period and compare.",
    });
    expect(analyticsDataApi.executeAction).not.toHaveBeenCalled();
  });

  test('fails a widget whose query returns no rows', async () => {
    vi.mocked(analyticsDataApi.executeAction).mockResolvedValue({ success: true, response: { rows: [] } });
    expect((await checkWidgetData(WIDGET, '30d', TOKEN_MOCK, signal))?.detail).toBe(
      'The query returned no data for the board period.',
    );
  });

  test('fails a widget whose run errors', async () => {
    vi.mocked(analyticsDataApi.executeAction).mockResolvedValue({ success: false, errorMessage: 'boom' });
    expect((await checkWidgetData(WIDGET, '30d', TOKEN_MOCK, signal))?.detail).toBe('The query failed: boom.');
  });

  test('fails a widget whose entity cannot be read', async () => {
    vi.mocked(analyticsDataApi.getEntitySchema).mockResolvedValue({ success: false });
    expect((await checkWidgetData(WIDGET, '30d', TOKEN_MOCK, signal))?.detail).toBe(
      'The entity "dial_usage_log" could not be read.',
    );
  });
});
