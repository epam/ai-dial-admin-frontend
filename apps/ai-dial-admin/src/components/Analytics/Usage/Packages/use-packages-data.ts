'use client';

import { Dispatch, SetStateAction, useEffect, useMemo, useRef, useState } from 'react';

import { getPackageCatalog } from '@/src/app/[lang]/dashboards/actions';
import { RateLimitSchedule } from '@/src/models/system-properties';
import { useAnalyticsQuery } from '@/src/components/Analytics/Common/use-analytics-query';
import {
  getMonth,
  getPreviousMonthPeriod,
  getPreviousYearPeriod,
  getYear,
  toDayStartMs,
} from '@/src/components/Analytics/Usage/Packages/utils';
import {
  BudgetMonth,
  BudgetYear,
  ConsumerKind,
  DailyInstanceSpend,
  HolderSpend,
  PackageCatalog,
  PackagesParts,
  PackagesRaw,
  PeriodSpend,
  PreviousPeriods,
  QuerySplit,
  SpendSplit,
} from '@/src/components/Analytics/Usage/Packages/models';
import {
  PACKAGES_PAGE,
  buildDailyInstanceSql,
  buildHolderSpendSql,
  buildInstanceUseSql,
  buildLimitHitsSql,
  buildPeriodSql,
  buildPopulationSql,
  buildYearInstanceSql,
} from '@/src/components/Analytics/Usage/Packages/queries';
import { LoadFailureNotice } from '@/src/components/Analytics/Usage/use-load-failure-notice';

const MAX_PAGES = 5;
const KEY_AUTH = 'api_key';

const toKind = (auth: unknown): ConsumerKind => (toText(auth) === KEY_AUTH ? ConsumerKind.Apps : ConsumerKind.People);

type Row = Record<string, unknown>;

const toNumber = (raw: unknown): number => (typeof raw === 'number' ? raw : Number(raw ?? 0));
const toText = (raw: unknown): string => (raw == null ? '' : String(raw));
const toStrings = (raw: unknown): string[] => (Array.isArray(raw) ? raw.map(String) : []);
const toMs = (raw: unknown): number => new Date(String(raw)).getTime();

interface Params {
  monthStartMs: number;
  schedule: RateLimitSchedule;
  splits: QuerySplit[];
  refreshToken: number;
  notice: LoadFailureNotice;
}

interface State {
  raw: PackagesRaw;
  pending: Set<keyof PackagesParts>;
  pendingSplits: Set<QuerySplit>;
  isLoading: boolean;
}

interface LoadedDaily {
  month: BudgetMonth;
  splits: Set<QuerySplit>;
}

type Parts = PackagesParts;
type Read = (sql: string, isQuiet?: boolean) => Promise<Row[] | null>;
type SetPart = <K extends keyof Parts>(key: K, value: Parts[K]) => void;

const EMPTY_CATALOG: PackageCatalog = { policies: [], assignments: [], keys: [] };

const NO_PARTS: Parts = {
  catalog: null,
  daily: null,
  uses: null,
  holderSpends: null,
  population: null,
  yearSpend: null,
  previousMonth: null,
  previousYear: null,
  limitHits: null,
};

const MONTH_PARTS: (keyof Parts)[] = [
  'uses',
  'holderSpends',
  'yearSpend',
  'previousMonth',
  'previousYear',
  'limitHits',
];
const SHARED_PARTS: (keyof Parts)[] = ['catalog', 'population'];
const DAILY_PARTS: (keyof Parts)[] = ['daily'];

const readPaged = async (read: Read, build: (offset: number) => string, isQuiet = false): Promise<Row[]> => {
  const rows: Row[] = [];
  for (let index = 0; index < MAX_PAGES; index++) {
    const chunk = await read(build(index * PACKAGES_PAGE), isQuiet);
    if (chunk == null) {
      return [];
    }
    rows.push(...chunk);
    if (chunk.length < PACKAGES_PAGE) {
      break;
    }
  }
  return rows;
};

const readCatalog = async (): Promise<PackageCatalog> => {
  try {
    return await getPackageCatalog();
  } catch {
    return EMPTY_CATALOG;
  }
};

const loadShared = (read: Read, month: BudgetMonth, set: SetPart): Promise<unknown>[] => [
  readCatalog().then((catalog) => set('catalog', catalog)),
  readPaged(read, (offset) => buildPopulationSql(month.startMs, month.endMs, offset)).then((rows) =>
    set(
      'population',
      rows.map((row) => ({ costObject: toText(row.co), who: toText(row.who), roles: toStrings(row.roles) })),
    ),
  ),
];

const toHolderSpends = (rows: Row[]): HolderSpend[] =>
  rows.map((row) => ({
    costObject: toText(row.co),
    instance: toText(row.inst),
    who: toText(row.who),
    spend: toNumber(row.spend),
    firstMs: toMs(row.first),
  }));

const toPeriodSpends = (rows: Row[]): PeriodSpend[] =>
  rows.map((row) => ({
    costObject: toText(row.co),
    instance: toText(row.inst),
    total: toNumber(row.total),
    toDate: toNumber(row.to_date),
  }));

const toGroup = (split: QuerySplit, raw: unknown): string => (split === SpendSplit.Kind ? toKind(raw) : toText(raw));

const readDaily = async (read: Read, month: BudgetMonth, split: QuerySplit): Promise<DailyInstanceSpend[]> => {
  const rows = await readPaged(read, (offset) =>
    buildDailyInstanceSql(month.startMs, month.endMs, month.dayShiftMinutes, split, offset),
  );
  return rows.map((row) => ({
    dayMs: toDayStartMs(month, toMs(row.d)),
    costObject: toText(row.co),
    instance: toText(row.inst),
    group: toGroup(split, row.g),
    spend: toNumber(row.spend),
  }));
};

const withSplits = (pending: Set<QuerySplit>, splits: QuerySplit[], isPending: boolean): Set<QuerySplit> => {
  const next = new Set(pending);
  splits.forEach((split) => (isPending ? next.add(split) : next.delete(split)));
  return next;
};

const loadMonth = (
  read: Read,
  month: BudgetMonth,
  year: BudgetYear,
  previous: PreviousPeriods,
  set: SetPart,
): Promise<unknown>[] => [
  readPaged(read, (offset) => buildInstanceUseSql(month.startMs, month.endMs, offset)).then((rows) =>
    set(
      'uses',
      rows.map((row) => ({
        costObject: toText(row.co),
        instance: toText(row.inst),
        users: toNumber(row.users),
        spend: toNumber(row.spend),
      })),
    ),
  ),
  readPaged(read, (offset) => buildHolderSpendSql(month.startMs, month.endMs, offset)).then((rows) =>
    set('holderSpends', toHolderSpends(rows)),
  ),
  readPaged(read, (offset) => buildYearInstanceSql(year.startMs, year.endMs, year.dayShiftMinutes, offset)).then(
    (rows) =>
      set(
        'yearSpend',
        rows.map((row) => ({
          monthIndex: new Date(toMs(row.m)).getUTCMonth(),
          costObject: toText(row.co),
          instance: toText(row.inst),
          spend: toNumber(row.spend),
          firstMs: toMs(row.first),
        })),
      ),
  ),
  readPaged(read, (offset) => buildPeriodSql(previous.month, offset)).then((rows) =>
    set('previousMonth', toPeriodSpends(rows)),
  ),
  readPaged(read, (offset) => buildPeriodSql(previous.year, offset)).then((rows) =>
    set('previousYear', toPeriodSpends(rows)),
  ),
  readPaged(read, (offset) => buildLimitHitsSql(month.startMs, month.endMs, offset)).then((rows) =>
    set(
      'limitHits',
      rows.map((row) => ({ costObject: toText(row.co), who: toText(row.who), firstMs: toMs(row.first) })),
    ),
  ),
];

type RunSql = ReturnType<typeof useAnalyticsQuery>['runSql'];

const createRead =
  (runSql: RunSql, report: LoadFailureNotice['report'], isActive: () => boolean): Read =>
  async (sql, isQuiet = false) => {
    const outcome = await runSql(sql);
    if (!outcome.isSuccess) {
      if (!outcome.isCancelled && !isQuiet && isActive()) {
        report(outcome.error);
      }
      return null;
    }
    return outcome.result?.rows ?? [];
  };

const withPending = (pending: Set<keyof Parts>, keys: (keyof Parts)[], isPending: boolean): Set<keyof Parts> => {
  const next = new Set(pending);
  keys.forEach((key) => (isPending ? next.add(key) : next.delete(key)));
  return next;
};

const createSet =
  (
    setParts: Dispatch<SetStateAction<Parts>>,
    setPending: Dispatch<SetStateAction<Set<keyof Parts>>>,
    isActive: () => boolean,
  ): SetPart =>
  (key, value) => {
    if (isActive()) {
      setParts((current) => ({ ...current, [key]: value }));
      setPending((current) => withPending(current, [key], false));
    }
  };

export const usePackagesData = ({ monthStartMs, schedule, splits, refreshToken, notice }: Params): State => {
  const { runSql } = useAnalyticsQuery();
  const [parts, setParts] = useState<Parts>(NO_PARTS);
  const [pending, setPending] = useState<Set<keyof Parts>>(
    () => new Set([...SHARED_PARTS, ...MONTH_PARTS, ...DAILY_PARTS]),
  );
  const [pendingSplits, setPendingSplits] = useState<Set<QuerySplit>>(() => new Set(splits));
  const [loadedMonthStartMs, setLoadedMonthStartMs] = useState(monthStartMs);
  const loadedDaily = useRef<LoadedDaily | null>(null);
  const splitsKey = [...new Set(splits)].sort().join(',');
  const { report, reset } = notice;

  // eslint-disable-next-line react-hooks/exhaustive-deps -- a refresh re-reads the clock, so today's day moves on
  const month = useMemo(() => getMonth(monthStartMs, Date.now(), schedule), [monthStartMs, schedule, refreshToken]);
  const year = useMemo(() => getYear(month.startMs, Date.now(), schedule), [month, schedule]);
  const previous = useMemo(
    (): PreviousPeriods => ({
      month: getPreviousMonthPeriod(month, Date.now(), schedule),
      year: getPreviousYearPeriod(year, Date.now(), schedule),
    }),
    [month, year, schedule],
  );

  if (loadedMonthStartMs !== monthStartMs) {
    setLoadedMonthStartMs(monthStartMs);
    setParts(NO_PARTS);
  }

  useEffect(() => {
    let isActive = true;
    const read = createRead(runSql, report, () => isActive);
    const set = createSet(setParts, setPending, () => isActive);
    reset();
    setPending((current) => withPending(current, SHARED_PARTS, true));
    void Promise.all(loadShared(read, month, set));

    return () => {
      isActive = false;
    };
  }, [month, runSql, report, reset]);

  useEffect(() => {
    let isActive = true;
    const read = createRead(runSql, report, () => isActive);
    const set = createSet(setParts, setPending, () => isActive);

    setPending((current) => withPending(current, MONTH_PARTS, true));
    void Promise.all(loadMonth(read, month, year, previous, set));

    return () => {
      isActive = false;
    };
  }, [month, year, previous, runSql, report]);

  useEffect(() => {
    const isNewMonth = loadedDaily.current?.month !== month;
    const loaded: LoadedDaily = isNewMonth ? { month, splits: new Set() } : (loadedDaily.current as LoadedDaily);
    loadedDaily.current = loaded;
    const missing = (splitsKey.split(',') as QuerySplit[]).filter((split) => !loaded.splits.has(split));
    if (missing.length === 0) {
      return;
    }
    let isActive = true;
    const read = createRead(runSql, report, () => isActive);
    const done = new Set<QuerySplit>();
    missing.forEach((split) => loaded.splits.add(split));
    setPendingSplits((current) => withSplits(current, missing, true));
    if (isNewMonth) {
      setPending((current) => withPending(current, DAILY_PARTS, true));
    }

    const loadSplit = async (split: QuerySplit): Promise<void> => {
      const rows = await readDaily(read, month, split);
      if (isActive) {
        done.add(split);
        setParts((current) => ({ ...current, daily: { ...current.daily, [split]: rows } }));
        setPendingSplits((current) => withSplits(current, [split], false));
      }
    };
    const loadAll = async (): Promise<void> => {
      await Promise.all(missing.map(loadSplit));
      if (isActive) {
        setPending((current) => withPending(current, DAILY_PARTS, false));
      }
    };
    void loadAll();

    return () => {
      isActive = false;
      missing.filter((split) => !done.has(split)).forEach((split) => loaded.splits.delete(split));
    };
  }, [month, splitsKey, runSql, report]);

  const raw = useMemo((): PackagesRaw => ({ month, year, ...parts }), [month, year, parts]);
  const isLoading = pending.size > 0 || pendingSplits.size > 0;

  return { raw, pending, pendingSplits, isLoading };
};
