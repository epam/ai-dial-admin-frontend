'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAnalyticsQuery } from '@/src/components/Analytics/Common/use-analytics-query';
import {
  BREAKDOWN_TAB_COLUMN,
  BREAKDOWN_TAB_QUALIFIERS,
  DONUT_SLICE_COUNT,
} from '@/src/components/Analytics/Usage/constants';
import {
  BreakdownRow,
  BreakdownTab,
  BucketPoint,
  CallerCounts,
  CallerSource,
  ComparedWindows,
  DimensionBucketPoint,
  DonutMetric,
  RequestState,
  SpendBucket,
  TimeSeriesView,
  RowScope,
  UsageMeasures,
  UsageView,
} from '@/src/components/Analytics/Usage/models';
import {
  CALLERS_ALIAS,
  CALLS_ALIAS,
  QueryScope,
  SPEND_ALIAS,
  buildBucketedQuery,
  buildCallersBucketedQuery,
  buildCallersQuery,
  buildDimensionBucketedQuery,
  buildSpendBucketedQuery,
  buildTabQuery,
  buildTotalsQuery,
} from '@/src/components/Analytics/Usage/queries';
import {
  foldBreakdownRows,
  foldBucketPoints,
  foldDimensionBuckets,
  foldSpendBuckets,
  readMeasures,
  toNumber,
} from '@/src/components/Analytics/Usage/utils/folds';
import { padSpendBuckets } from '@/src/components/Analytics/Usage/utils/buckets';
import { getSpendResolution } from '@/src/components/Analytics/Usage/utils/spend-resolution';
import { ChartResolution } from '@/src/utils/time-filter/get-chart-resolution';
import { LoadFailureNotice } from '@/src/components/Analytics/Usage/use-load-failure-notice';

const pending = <T>(): RequestState<T> => ({ data: null, isLoading: true, hasFailed: false });
const failed = <T>(): RequestState<T> => ({ data: null, isLoading: false, hasFailed: true });
const loaded = <T>(data: T): RequestState<T> => ({ data, isLoading: false, hasFailed: false });

interface Params {
  view: UsageView;
  rows: RowScope;
  madeRows: RowScope | null;
  /** The tabs read from `madeRows` rather than from `rows`. */
  madeTabs: BreakdownTab[];
  /** The spend plot reads `madeRows`, as the money cards do. */
  isMoneyFromMade: boolean;
  windows: ComparedWindows;
  resolution: ChartResolution;
  tab: BreakdownTab;
  /** The tab the share chart and the split plot rank by: the block's first. */
  leadingTab: BreakdownTab;
  tabLimit: number;
  donutLimit: number;
  donutMetric: DonutMetric;
  timeSeriesView: TimeSeriesView;
  /** Changing this re-issues every request; the manual refresh control increments it. */
  refreshToken: number;
  /** Shared with the heatmap's hook, so one outage is one notification. */
  notice: LoadFailureNotice;
  callerSource: CallerSource;
}

export interface UsageDashboardData {
  totals: RequestState<UsageMeasures | null>;
  previousTotals: RequestState<UsageMeasures | null>;
  buckets: RequestState<BucketPoint[]>;
  callers: CallerCounts;
  donutRows: RequestState<BreakdownRow[]>;
  donutRowsMetric: DonutMetric;
  dimensionBuckets: RequestState<DimensionBucketPoint[]>;
  spendBuckets: RequestState<SpendBucket[]>;
  tabRows: RequestState<BreakdownRow[]>;
  previousTabRows: RequestState<BreakdownRow[]>;
  /** Totals over `madeRows`; loaded empty where the block reads none. */
  madeTotals: RequestState<UsageMeasures | null>;
  previousMadeTotals: RequestState<UsageMeasures | null>;
  /** A widened donut limit is read without clearing the rows, so it says it is reading separately. */
  isDonutReadingMore: boolean;
  isRefreshing: boolean;
}

export const useUsageDashboardData = ({
  view,
  rows,
  madeRows,
  madeTabs,
  isMoneyFromMade,
  windows,
  resolution,
  tab,
  leadingTab,
  tabLimit,
  donutLimit,
  donutMetric,
  timeSeriesView,
  refreshToken,
  notice,
  callerSource,
}: Params): UsageDashboardData => {
  const { report, reset } = notice;

  const [totals, setTotals] = useState<RequestState<UsageMeasures | null>>(pending);
  const [previousTotals, setPreviousTotals] = useState<RequestState<UsageMeasures | null>>(loaded(null));
  const [buckets, setBuckets] = useState<RequestState<BucketPoint[]>>(pending);
  const [callerCount, setCallerCount] = useState<RequestState<number | null>>(pending);
  const [previousCallerCount, setPreviousCallerCount] = useState<RequestState<number | null>>(loaded(null));
  const [callerBuckets, setCallerBuckets] = useState<RequestState<BucketPoint[]>>(pending);
  const [donutRows, setDonutRows] = useState<RequestState<BreakdownRow[]>>(pending);
  /**
   * The measure the rows on screen were ranked by, which lags the selected one while a re-ranking
   * is in flight. The card reads by this rather than by the selection, so switching the measure
   * neither empties the ring — which collapsed the card and moved every widget below it — nor
   * states the old rows' figures under the new measure's name.
   */
  const [donutRowsMetric, setDonutRowsMetric] = useState<DonutMetric>(donutMetric);
  const [isDonutReadingMore, setIsDonutReadingMore] = useState(false);
  const [dimensionBuckets, setDimensionBuckets] = useState<RequestState<DimensionBucketPoint[]>>(loaded([]));
  const [spendBuckets, setSpendBuckets] = useState<RequestState<SpendBucket[]>>(loaded([]));
  const [tabRows, setTabRows] = useState<RequestState<BreakdownRow[]>>(pending);
  const [previousTabRows, setPreviousTabRows] = useState<RequestState<BreakdownRow[]>>(loaded([]));
  const [madeTotals, setMadeTotals] = useState<RequestState<UsageMeasures | null>>(loaded(null));
  const [previousMadeTotals, setPreviousMadeTotals] = useState<RequestState<UsageMeasures | null>>(loaded(null));

  // A superseded response must not overwrite a newer one.
  const viewGeneration = useRef(0);
  const callerGeneration = useRef(0);
  const tabGeneration = useRef(0);
  const splitGeneration = useRef(0);
  const spendGeneration = useRef(0);
  const donutGeneration = useRef(0);
  const madeGeneration = useRef(0);
  /** What the donut is reading, apart from how many rows of it: a change here empties the rows. */
  const donutScope = [
    view,
    leadingTab,
    windows.current.startDate.getTime(),
    windows.current.endDate.getTime(),
    refreshToken,
  ].join('|');
  const donutScopeKey = useRef(donutScope);

  const callerScope = useMemo(() => ({ view, callerSource, ...rows }), [view, callerSource, rows]);
  const baseScope = useMemo(() => ({ view, callerSource: CallerSource.None, ...rows }), [view, rows]);
  const madeScope = useMemo(
    () => (madeRows ? { view, callerSource: CallerSource.None, ...madeRows } : null),
    [view, madeRows],
  );
  const madeTabsKey = madeTabs.join('|');
  /** The rows a tab ranks: the calls the entity made for a tab that reads those, its own rows otherwise. */
  const scopeOf = useCallback(
    (of: BreakdownTab) => (madeScope && madeTabs.includes(of) ? madeScope : baseScope),
    // `madeTabsKey` stands in for `madeTabs`, which a caller may build afresh on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [baseScope, madeScope, madeTabsKey],
  );
  const donutBaseScope = scopeOf(leadingTab);
  const tabBaseScope = scopeOf(tab);
  const spendBaseScope = isMoneyFromMade && madeScope ? madeScope : baseScope;

  /** A failure states itself once, in a notification; the widget it feeds falls back to empty. */
  const reportFailed = useCallback(
    <T>(error?: string): RequestState<T> => {
      report(error);

      return failed<T>();
    },
    [report],
  );

  // Cancels what is still in flight when the page goes away, so neither the reads nor a notice about
  // them outlive it. Every `then` below therefore drops a cancelled outcome before it reports anything.
  const { runQuery } = useAnalyticsQuery();

  useEffect(() => {
    viewGeneration.current += 1;
    const generation = viewGeneration.current;
    const isCurrent = () => generation === viewGeneration.current;

    reset();
    setBuckets(pending);
    setTotals(pending);
    const currentScope: QueryScope = { ...baseScope, window: windows.current };

    void runQuery(buildBucketedQuery(currentScope, resolution)).then(({ result, error, isCancelled }) => {
      if (!isCurrent() || isCancelled) return;
      setBuckets(result ? loaded(foldBucketPoints(result)) : reportFailed(error));
    });

    void runQuery(buildTotalsQuery(currentScope)).then(({ result, error, isCancelled }) => {
      if (!isCurrent() || isCancelled) return;
      const row = result?.rows?.[0];
      setTotals(result ? loaded(row ? readMeasures(row) : null) : reportFailed(error));
    });

    if (!windows.previous) {
      setPreviousTotals(loaded(null));
      return;
    }

    setPreviousTotals(pending);

    void runQuery(buildTotalsQuery({ ...baseScope, window: windows.previous })).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        const row = result?.rows?.[0];
        setPreviousTotals(result ? loaded(row ? readMeasures(row) : null) : reportFailed(error));
      },
    );
  }, [baseScope, windows, resolution, refreshToken, runQuery, reset, reportFailed]);

  useEffect(() => {
    callerGeneration.current += 1;
    const generation = callerGeneration.current;
    const isCurrent = () => generation === callerGeneration.current;
    const readCount = (row?: Record<string, unknown>) => (row ? toNumber(row[CALLERS_ALIAS]) : null);

    if (callerSource === CallerSource.None) {
      setCallerCount(loaded(null));
      setPreviousCallerCount(loaded(null));
      setCallerBuckets(loaded([]));
      return;
    }

    setCallerCount(pending);
    setCallerBuckets(pending);
    const currentScope: QueryScope = { ...callerScope, window: windows.current };

    void runQuery(buildCallersBucketedQuery(currentScope, resolution)).then(({ result, error, isCancelled }) => {
      if (!isCurrent() || isCancelled) return;
      setCallerBuckets(result ? loaded(foldBucketPoints(result)) : reportFailed(error));
    });

    void runQuery(buildCallersQuery(currentScope)).then(({ result, error, isCancelled }) => {
      if (!isCurrent() || isCancelled) return;
      setCallerCount(result ? loaded(readCount(result.rows?.[0])) : reportFailed(error));
    });

    if (!windows.previous) {
      setPreviousCallerCount(loaded(null));
      return;
    }

    setPreviousCallerCount(pending);
    void runQuery(buildCallersQuery({ ...callerScope, window: windows.previous })).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        setPreviousCallerCount(result ? loaded(readCount(result.rows?.[0])) : reportFailed(error));
      },
    );
  }, [callerScope, callerSource, windows, resolution, refreshToken, runQuery, reportFailed]);

  const callers = useMemo(
    () => ({ current: callerCount, previous: previousCallerCount, buckets: callerBuckets }),
    [callerCount, previousCallerCount, callerBuckets],
  );

  // The stack plots the same entities the share chart names, so it waits for that ranking rather
  // than ranking again — and it is issued only while the split view is the one being read.
  const donutTab = leadingTab;
  const seriesIds = useMemo(
    () => (donutRows.data ?? []).slice(0, DONUT_SLICE_COUNT).map((row) => row.id),
    [donutRows.data],
  );
  const seriesKey = seriesIds.join('\u0000');

  useEffect(() => {
    splitGeneration.current += 1;
    const generation = splitGeneration.current;
    const isCurrent = () => generation === splitGeneration.current;

    if (timeSeriesView !== TimeSeriesView.ByDimension || seriesIds.length === 0) {
      setDimensionBuckets(loaded([]));
      return;
    }

    setDimensionBuckets(pending);
    void runQuery(
      buildDimensionBucketedQuery({ ...donutBaseScope, window: windows.current }, resolution, donutTab, seriesIds),
    ).then(({ result, error, isCancelled }) => {
      if (!isCurrent() || isCancelled) return;
      setDimensionBuckets(
        result ? loaded(foldDimensionBuckets(result, BREAKDOWN_TAB_COLUMN[donutTab])) : reportFailed(error),
      );
    });
    // `seriesKey` stands in for `seriesIds`, which is a fresh array on every response.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donutBaseScope, windows, resolution, donutTab, seriesKey, timeSeriesView, refreshToken, runQuery, reportFailed]);

  /**
   * The share chart names the view's leading dimension. Driving it from the breakdown tab made it
   * reload — and change meaning — every time the reader switched tabs below it, so it has its own
   * request; and its own effect, so widening it for the full-list dialog re-reads nothing else.
   *
   * Widening the limit keeps the rows already on screen. The response feeds the ring and the split
   * plot, and clearing it put both back on their skeletons every time the dialog read a further
   * block — the widgets below flashed while nothing about them had changed.
   */
  useEffect(() => {
    donutGeneration.current += 1;
    const generation = donutGeneration.current;
    const isSameScope = donutScopeKey.current === donutScope;
    donutScopeKey.current = donutScope;

    if (isSameScope) {
      setIsDonutReadingMore(true);
    } else {
      // A new scope empties the rows, so the widget is loading rather than reading further: leaving
      // the flag set drew a skeleton and a "reading more" spinner at once.
      setIsDonutReadingMore(false);
      setDonutRows(pending);
    }

    void runQuery(
      buildTabQuery({ ...donutBaseScope, window: windows.current }, leadingTab, donutLimit, {
        orderBy: donutMetric === DonutMetric.Cost ? SPEND_ALIAS : CALLS_ALIAS,
      }),
    ).then(({ result, error, isCancelled }) => {
      if (generation !== donutGeneration.current || isCancelled) return;
      setIsDonutReadingMore(false);
      setDonutRowsMetric(donutMetric);
      setDonutRows(
        result
          ? loaded(foldBreakdownRows(result, BREAKDOWN_TAB_COLUMN[leadingTab], BREAKDOWN_TAB_QUALIFIERS[leadingTab]))
          : reportFailed(error),
      );
    });
    // `donutScope` is read through a ref, so it is not a dependency of its own effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [donutBaseScope, view, leadingTab, donutMetric, windows, donutLimit, refreshToken, runQuery, reportFailed]);

  useEffect(() => {
    spendGeneration.current += 1;
    const generation = spendGeneration.current;
    const isCurrent = () => generation === spendGeneration.current;

    if (timeSeriesView !== TimeSeriesView.Cost) {
      setSpendBuckets(loaded([]));
      return;
    }

    setSpendBuckets(pending);
    const spendResolution = getSpendResolution(windows.current);

    void runQuery(buildSpendBucketedQuery({ ...spendBaseScope, window: windows.current }, spendResolution)).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        setSpendBuckets(
          result
            ? loaded(padSpendBuckets(foldSpendBuckets(result), windows.current, spendResolution))
            : reportFailed(error),
        );
      },
    );
  }, [spendBaseScope, windows, timeSeriesView, refreshToken, runQuery, reportFailed]);

  useEffect(() => {
    tabGeneration.current += 1;
    const generation = tabGeneration.current;
    const isCurrent = () => generation === tabGeneration.current;
    const column = BREAKDOWN_TAB_COLUMN[tab];
    const qualifiers = BREAKDOWN_TAB_QUALIFIERS[tab];

    setTabRows(pending);
    void runQuery(buildTabQuery({ ...tabBaseScope, window: windows.current }, tab, tabLimit)).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        setTabRows(result ? loaded(foldBreakdownRows(result, column, qualifiers)) : reportFailed(error));
      },
    );

    if (!windows.previous) {
      setPreviousTabRows(loaded([]));
      return;
    }

    setPreviousTabRows(pending);
    void runQuery(buildTabQuery({ ...tabBaseScope, window: windows.previous }, tab, tabLimit)).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        setPreviousTabRows(result ? loaded(foldBreakdownRows(result, column, qualifiers)) : reportFailed(error));
      },
    );
  }, [tabBaseScope, windows, tab, tabLimit, refreshToken, runQuery, reportFailed]);

  /**
   * Totals over the calls the entity made: the token figures, and the total a share of those calls is
   * taken of. One per window, as the block's own totals are; none where the block reads no `made` row.
   */
  useEffect(() => {
    madeGeneration.current += 1;
    const generation = madeGeneration.current;
    const isCurrent = () => generation === madeGeneration.current;

    if (!madeScope) {
      setMadeTotals(loaded(null));
      setPreviousMadeTotals(loaded(null));
      return;
    }

    setMadeTotals(pending);
    void runQuery(buildTotalsQuery({ ...madeScope, window: windows.current })).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        const row = result?.rows?.[0];
        setMadeTotals(result ? loaded(row ? readMeasures(row) : null) : reportFailed(error));
      },
    );

    if (!windows.previous) {
      setPreviousMadeTotals(loaded(null));
      return;
    }

    setPreviousMadeTotals(pending);
    void runQuery(buildTotalsQuery({ ...madeScope, window: windows.previous })).then(
      ({ result, error, isCancelled }) => {
        if (!isCurrent() || isCancelled) return;
        const row = result?.rows?.[0];
        setPreviousMadeTotals(result ? loaded(row ? readMeasures(row) : null) : reportFailed(error));
      },
    );
  }, [madeScope, windows, refreshToken, runQuery, reportFailed]);

  // Every request the page has in flight, not just the ones behind the first widget: the control
  // re-enabling while a window is still arriving invites a second round of the same reads.
  const isRefreshing = [
    totals,
    previousTotals,
    buckets,
    callerCount,
    previousCallerCount,
    callerBuckets,
    donutRows,
    dimensionBuckets,
    spendBuckets,
    tabRows,
    previousTabRows,
    madeTotals,
    previousMadeTotals,
  ].some((request) => request.isLoading);

  return {
    totals,
    previousTotals,
    buckets,
    callers,
    donutRows,
    donutRowsMetric,
    dimensionBuckets,
    spendBuckets,
    tabRows,
    previousTabRows,
    madeTotals,
    previousMadeTotals,
    isDonutReadingMore,
    isRefreshing,
  };
};
