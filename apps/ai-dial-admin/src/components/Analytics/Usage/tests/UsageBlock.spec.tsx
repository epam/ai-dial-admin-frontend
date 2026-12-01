import { act, render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { VIEW_BREAKDOWN_TABS } from '@/src/components/Analytics/Usage/constants';
import {
  BreakdownTab,
  CallerSource,
  ComparePeriod,
  DonutMetric,
  UsageView,
} from '@/src/components/Analytics/Usage/models';
import { BUCKET_ALIAS, CALLERS_ALIAS, CALLS_ALIAS } from '@/src/components/Analytics/Usage/queries';
import UsageBlock from '@/src/components/Analytics/Usage/UsageBlock';
import { getBlockTabs, getEntityBlocks } from '@/src/components/Analytics/Usage/utils/entity-blocks';
import { buildEntityScope } from '@/src/components/Analytics/Usage/utils/entity-scope';
import { StructuredQuery } from '@/src/models/analytics/query';
import { ApplicationRoute } from '@/src/types/routes';

const runQueryMock = vi.fn();
const RUNNER = { runQuery: (...args: unknown[]) => runQueryMock(...args), runSql: vi.fn() };
vi.mock('@/src/components/Analytics/Common/use-analytics-query', () => ({
  useAnalyticsQuery: () => RUNNER,
}));

// The widgets are stand-ins: this spec is about which total each share is taken of.
const breakdownPropsSpy = vi.fn();
vi.mock('@/src/components/Analytics/Usage/Breakdown/BreakdownTable', () => ({
  default: (props: unknown) => {
    breakdownPropsSpy(props);
    return null;
  },
}));
const sharePropsSpy = vi.fn();
vi.mock('@/src/components/Analytics/Usage/Charts/ShareBreakdown', () => ({
  default: (props: unknown) => {
    sharePropsSpy(props);
    return null;
  },
}));
vi.mock('@/src/components/Analytics/Usage/Charts/TimeSeries', () => ({ default: () => null }));
vi.mock('@/src/components/Analytics/Usage/Charts/ActivityHeatmap', () => ({ default: () => null }));
vi.mock('@/src/components/Analytics/Usage/Kpi/KpiRow', () => ({ default: () => null }));

interface BreakdownProps {
  onTabChange: (tab: BreakdownTab) => void;
}

const OWN_CALLS = 2;
const MADE_CALLS = 6;

const WINDOWS = { current: { startDate: new Date('2026-01-01'), endDate: new Date('2026-01-02') } };
const NOTICE = { report: vi.fn(), reset: vi.fn() };

const isTotals = (query: StructuredQuery) => !query.group_by?.length;
const isMade = (query: StructuredQuery) => JSON.stringify(query.filter).includes('"name":"execution_path"');

const onTabChangeOfLastRender = () => (breakdownPropsSpy.mock.lastCall?.[0] as BreakdownProps).onTabChange;

const expectBreakdownTotal = (tab: BreakdownTab, windowTotal: number) =>
  expect(breakdownPropsSpy).toHaveBeenLastCalledWith(expect.objectContaining({ tab, windowTotal }));

const expectDonutTotal = (windowTotalCalls: number) =>
  expect(sharePropsSpy).toHaveBeenLastCalledWith(expect.objectContaining({ windowTotalCalls }));

const renderApplicationLlm = () => {
  const [llm] = getEntityBlocks(ApplicationRoute.Applications);

  render(
    <UsageBlock
      view={UsageView.Llm}
      callerSource={CallerSource.Principal}
      reads={llm}
      scope={buildEntityScope(ApplicationRoute.Applications, 'rag') ?? { own: [] }}
      tabs={getBlockTabs(llm)}
      windows={WINDOWS}
      resolution={{ value: 1, unit: 'h' }}
      compare={ComparePeriod.Off}
      refreshToken={0}
      notice={NOTICE}
      onRefreshingChange={vi.fn()}
    />,
  );
};

beforeEach(() => {
  breakdownPropsSpy.mockReset();
  sharePropsSpy.mockReset();
  runQueryMock.mockReset();
  runQueryMock.mockImplementation(async (query: StructuredQuery) => ({
    isSuccess: true,
    result: { rows: isTotals(query) ? [{ [CALLS_ALIAS]: isMade(query) ? MADE_CALLS : OWN_CALLS }] : [] },
  }));
});

describe("UsageBlock on an application's LLM view", () => {
  test('takes the Models shares of the model calls it made, not of its own requests', async () => {
    renderApplicationLlm();

    await waitFor(() => expectBreakdownTotal(BreakdownTab.Models, MADE_CALLS));
    expectDonutTotal(MADE_CALLS);
  });

  test('takes the Projects shares of its own requests, while the donut keeps the models it called', async () => {
    renderApplicationLlm();
    await waitFor(() => expectBreakdownTotal(BreakdownTab.Models, MADE_CALLS));

    act(() => onTabChangeOfLastRender()(BreakdownTab.Projects));

    await waitFor(() => expectBreakdownTotal(BreakdownTab.Projects, OWN_CALLS));
    expectDonutTotal(MADE_CALLS);
  });

  test('states cost on the Models tab, read from its call tree, and none on its own-call Projects tab', async () => {
    renderApplicationLlm();
    await waitFor(() => expectBreakdownTotal(BreakdownTab.Models, MADE_CALLS));
    expect(breakdownPropsSpy).toHaveBeenLastCalledWith(expect.objectContaining({ isCostOffered: true }));

    act(() => onTabChangeOfLastRender()(BreakdownTab.Projects));

    await waitFor(() => expectBreakdownTotal(BreakdownTab.Projects, OWN_CALLS));
    expect(breakdownPropsSpy).toHaveBeenLastCalledWith(expect.objectContaining({ isCostOffered: false }));
  });
});

describe('UsageBlock share chart measure', () => {
  const renderPage = (view: UsageView) => (
    <UsageBlock
      view={view}
      callerSource={CallerSource.Principal}
      scope={{ own: [] }}
      tabs={VIEW_BREAKDOWN_TABS[view]}
      windows={WINDOWS}
      resolution={{ value: 1, unit: 'h' }}
      compare={ComparePeriod.Off}
      refreshToken={0}
      notice={NOTICE}
      onRefreshingChange={vi.fn()}
    />
  );
  const lastMetric = () => (sharePropsSpy.mock.lastCall?.[0] as { metric: DonutMetric }).metric;

  test('opens on cost in the LLM view, takes calls where no cost is offered, and returns to cost', () => {
    const { rerender } = render(renderPage(UsageView.Llm));
    expect(lastMetric()).toBe(DonutMetric.Cost);

    rerender(renderPage(UsageView.Mcp));
    expect(lastMetric()).toBe(DonutMetric.Calls);

    rerender(renderPage(UsageView.Llm));
    expect(lastMetric()).toBe(DonutMetric.Cost);
  });
});

describe('UsageBlock caller count', () => {
  const COMPARED_WINDOWS = {
    ...WINDOWS,
    previous: { startDate: new Date('2025-12-31'), endDate: new Date('2026-01-01') },
  };

  const issuedQueries = () => runQueryMock.mock.calls.map(([query]) => query as StructuredQuery);
  const isBucketed = (query: StructuredQuery) => Boolean(query.group_by?.includes(BUCKET_ALIAS));
  const countsCallers = (query: StructuredQuery) => (query.select ?? []).some((entry) => entry.as === CALLERS_ALIAS);

  const renderComparedPage = () => {
    const view = UsageView.Llm;

    render(
      <UsageBlock
        view={view}
        callerSource={CallerSource.Principal}
        scope={{ own: [] }}
        tabs={VIEW_BREAKDOWN_TABS[view]}
        windows={COMPARED_WINDOWS}
        resolution={{ value: 1, unit: 'h' }}
        compare={ComparePeriod.PreviousPeriod}
        refreshToken={0}
        notice={NOTICE}
        onRefreshingChange={vi.fn()}
      />,
    );
  };

  const isCallersOnly = (query: StructuredQuery) =>
    (query.select ?? []).every((entry) => entry.as === CALLERS_ALIAS || entry.as === BUCKET_ALIAS);

  test("is asked for only by the caller card's own reads: a count per window and one per bucket", () => {
    renderComparedPage();

    const callerQueries = issuedQueries().filter(countsCallers);
    expect(callerQueries.filter(isTotals)).toHaveLength(2);
    expect(callerQueries.filter(isBucketed)).toHaveLength(1);
    expect(callerQueries).toHaveLength(3);
    expect(callerQueries.every(isCallersOnly)).toBe(true);
  });

  test('issues no bucketed read over the previous window', () => {
    renderComparedPage();

    expect(issuedQueries().filter(isBucketed)).toHaveLength(3);
  });
});
