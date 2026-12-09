import { describe, expect, test } from 'vitest';

import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import {
  BoardBuilderPhase,
  BoardCheckRule,
  BoardWidgetView,
  PlannedWidget,
  ProposeResult,
} from '@/src/models/analytics/board-builder';
import { ChartType, QueryResultView } from '@/src/models/analytics/query-builder';
import { SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import { checkPlan, findDate, findJudgementWord, parseSelectList } from '@/src/server/board-builder/check-plan';

const widget = (overrides: Partial<PlannedWidget> = {}): PlannedWidget => ({
  id: 'w1',
  sub_question: 'Which models cost the most?',
  view: BoardWidgetView.BarChart,
  data: 'Cost per model',
  filter: 'All',
  sort: 'Cost, highest first',
  compare: 'Previous month',
  lets_you_see: 'Each model ranked',
  title: 'Cost by model',
  inline_query: {
    name: 'Cost by model',
    sql: 'SELECT deployment AS model, sum(total_price) AS cost FROM dial_usage_log GROUP BY deployment',
    result_view: QueryResultView.Chart,
    chart: { type: ChartType.Bar, x_field: 'model', y_field: ['cost'] },
  },
  row_limit: 10,
  ...overrides,
});

const plan = (widgets: PlannedWidget[]): ProposeResult => ({
  contract_version: '2',
  phase: BoardBuilderPhase.Propose,
  summary: 'Cost by model.',
  not_split_by: [],
  widgets,
  dropped: [],
  changed: [],
});

const propose = (subQuestions: string[]): ProposeResult =>
  plan(subQuestions.map((sub_question, index) => widget({ id: `w${index + 1}`, sub_question })));

const build = plan;

const withSql = (sql: string) => widget({ inline_query: { ...widget().inline_query!, sql } });

describe('findJudgementWord', () => {
  test('finds a direction word regardless of case', () => {
    expect(findJudgementWord('Which models DROVE the cost?')).toBe('drove');
  });

  test('lets a question about what drives a measure through', () => {
    expect(findJudgementWord('What drives LLM costs from month to month?')).toBeUndefined();
  });
});

describe('findDate', () => {
  test('finds a month name and a year', () => {
    expect(findDate('Costs in October')).toBe('october');
    expect(findDate('Costs in 2026')).toBe('2026');
  });

  test('ignores the verb "may"', () => {
    expect(findDate('Which models may cost the most?')).toBeUndefined();
  });
});

describe('parseSelectList', () => {
  test('splits the select list at top level and reads aliases', () => {
    expect(
      parseSelectList('SELECT date_trunc(\'day\', request_time) AS day, count(*) AS "calls", deployment FROM t'),
    ).toEqual([
      { expression: "date_trunc('day', request_time)", alias: 'day' },
      { expression: 'count(*)', alias: 'calls' },
      { expression: 'deployment', alias: null },
    ]);
  });

  test('returns an empty list for text without a select', () => {
    expect(parseSelectList('not sql')).toEqual([]);
  });
});

describe('checkPlan — Propose', () => {
  test('passes a neutral plan', () => {
    expect(checkPlan(propose(['Which models cost the most?']))).toEqual([]);
  });

  test('fails a direction word and a month in a sub-question', () => {
    expect(checkPlan(propose(['Which models drove the growth in October?'])).map((failure) => failure.rule)).toEqual([
      BoardCheckRule.Neutral,
      BoardCheckRule.Recurs,
    ]);
  });

  test('sets no limit on the number of widgets', () => {
    expect(checkPlan(propose(Array.from({ length: 12 }, (_, index) => `Question ${index}`)))).toEqual([]);
  });
});

describe('checkPlan — planned queries', () => {
  test('skips the query checks for a widget kept from a saved query', () => {
    expect(checkPlan(build([widget({ inline_query: undefined, saved_query_id: 'q1' })]))).toEqual([]);
  });

  test('passes an aliased widget', () => {
    expect(checkPlan(build([widget()]))).toEqual([]);
  });

  test('fails a raw column used without an alias', () => {
    const failures = checkPlan(build([withSql('SELECT project_id, sum(total_price) AS cost FROM dial_usage_log')]));
    expect(failures).toEqual([
      {
        target: 'widget:w1',
        rule: BoardCheckRule.Words,
        detail: 'The column "project_id" has no alias; every shown column needs a plain-word alias.',
      },
    ]);
  });

  test('fails a split by a hash column even when aliased', () => {
    const failures = checkPlan(
      build([withSql('SELECT user_hash AS user, sum(total_price) AS cost FROM dial_usage_log')]),
    );
    expect(failures[0].detail).toBe('The widget splits by "user_hash", which holds hashes nobody recognises.');
  });

  test('lets a distinct count of hashes through', () => {
    expect(checkPlan(build([withSql('SELECT count(DISTINCT user_hash) AS users FROM dial_usage_log')]))).toEqual([]);
  });

  test('fails a chart type that does not fit the view', () => {
    const lineChart = widget({
      inline_query: { ...widget().inline_query!, chart: { type: ChartType.Line, x_field: 'model', y_field: ['cost'] } },
    });
    expect(checkPlan(build([lineChart]))[0]).toEqual({
      target: 'widget:w1',
      rule: BoardCheckRule.View,
      detail: 'A bar_chart widget needs a bar chart, got line.',
    });
  });

  test('fails a repeated id', () => {
    const failures = checkPlan(build([widget(), widget({ sub_question: 'Which projects cost the most?' })]));
    expect(failures.map((failure) => failure.rule)).toEqual([BoardCheckRule.Layout]);
  });

  test('checks nothing for Understand', () => {
    expect(
      checkPlan({
        contract_version: '1',
        phase: BoardBuilderPhase.Understand,
        understood_as: 'Costs in October',
        board: { name: 'x', description: 'y', form: 'drivers' as never },
        key_facts: [],
        time: { mode: SavedQueryTimeMode.Relative, period: '30d' },
        compare: ComparePeriod.Off,
        changed: [],
      }),
    ).toEqual([]);
  });
});
