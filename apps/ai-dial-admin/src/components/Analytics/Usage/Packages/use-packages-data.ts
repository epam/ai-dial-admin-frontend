'use client';

import { useEffect, useMemo, useState } from 'react';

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
  HolderSpend,
  PackageCatalog,
  PackagesParts,
  PackagesRaw,
  PeriodSpend,
  PreviousPeriods,
  SqlFilters,
} from '@/src/components/Analytics/Usage/Packages/models';
import {
  PACKAGES_PAGE,
  buildDailyInstanceSql,
  buildHarnessSql,
  buildHolderSpendSql,
  buildInstanceUseSql,
  buildModelsSql,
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
  filters: SqlFilters;
  refreshToken: number;
  notice: LoadFailureNotice;
}

interface State {
  raw: PackagesRaw;
  pending: Set<keyof PackagesParts>;
  isLoading: boolean;
}

type Parts = PackagesParts;
type Read = (sql: string, isQuiet?: boolean) => Promise<Row[] | null>;
type SetPart = <K extends keyof Parts>(key: K, value: Parts[K]) => void;

const EMPTY_CATALOG: PackageCatalog = { policies: [], assignments: [], keys: [] };

const NO_PARTS: Parts = {
  catalog: null,
  daily: null,
  uses: null,
  harnesses: null,
  holderSpends: null,
  pickedHolderSpends: null,
  population: null,
  yearSpend: null,
  previousMonth: null,
  previousYear: null,
  limitHits: null,
  models: null,
};

const FILTERED_PARTS: (keyof Parts)[] = [
  'daily',
  'uses',
  'harnesses',
  'holderSpends',
  'pickedHolderSpends',
  'yearSpend',
  'previousMonth',
  'previousYear',
  'limitHits',
];
const SHARED_PARTS: (keyof Parts)[] = ['catalog', 'population', 'models'];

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
  read(buildModelsSql(month.startMs, month.endMs)).then((rows) =>
    set('models', (rows ?? []).map((row) => toText(row.deployment)).filter(Boolean)),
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

const loadPickedHolders = async (read: Read, month: BudgetMonth, filters: SqlFilters, set: SetPart): Promise<void> => {
  if (filters.harness.length === 0 && filters.model.length === 0) {
    set('pickedHolderSpends', null);
    return;
  }
  const rows = await readPaged(read, (offset) => buildHolderSpendSql(month.startMs, month.endMs, filters, offset));
  set('pickedHolderSpends', toHolderSpends(rows));
};

const loadFiltered = (
  read: Read,
  month: BudgetMonth,
  year: BudgetYear,
  previous: PreviousPeriods,
  filters: SqlFilters,
  set: SetPart,
): Promise<unknown>[] => [
  readPaged(read, (offset) =>
    buildDailyInstanceSql(month.startMs, month.endMs, month.dayShiftMinutes, filters, offset),
  ).then((rows) =>
    set(
      'daily',
      rows.map((row) => ({
        dayMs: toDayStartMs(month, toMs(row.d)),
        costObject: toText(row.co),
        instance: toText(row.inst),
        kind: toKind(row.a),
        spend: toNumber(row.spend),
      })),
    ),
  ),
  readPaged(read, (offset) => buildInstanceUseSql(month.startMs, month.endMs, filters, offset)).then((rows) =>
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
  readPaged(read, (offset) => buildHarnessSql(month.startMs, month.endMs, filters.model, offset)).then((rows) =>
    set(
      'harnesses',
      rows.map((row) => ({
        harness: toText(row.h),
        costObject: toText(row.co),
        instance: toText(row.inst),
        spend: toNumber(row.spend),
      })),
    ),
  ),
  readPaged(read, (offset) =>
    buildHolderSpendSql(month.startMs, month.endMs, { ...filters, harness: [], model: [] }, offset),
  ).then((rows) => set('holderSpends', toHolderSpends(rows))),
  loadPickedHolders(read, month, filters, set),
  readPaged(read, (offset) =>
    buildYearInstanceSql(year.startMs, year.endMs, year.dayShiftMinutes, filters, offset),
  ).then((rows) =>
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
  readPaged(read, (offset) => buildPeriodSql(previous.month, filters, offset)).then((rows) =>
    set('previousMonth', toPeriodSpends(rows)),
  ),
  readPaged(read, (offset) => buildPeriodSql(previous.year, filters, offset)).then((rows) =>
    set('previousYear', toPeriodSpends(rows)),
  ),
  readPaged(read, (offset) => buildLimitHitsSql(month.startMs, month.endMs, filters, offset)).then((rows) =>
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

export const usePackagesData = ({ monthStartMs, schedule, filters, refreshToken, notice }: Params): State => {
  const { runSql } = useAnalyticsQuery();
  const [parts, setParts] = useState<Parts>(NO_PARTS);
  const [pending, setPending] = useState<Set<keyof Parts>>(() => new Set([...SHARED_PARTS, ...FILTERED_PARTS]));
  const [loadedMonthStartMs, setLoadedMonthStartMs] = useState(monthStartMs);
  const { report, reset } = notice;
  const { harness, model } = filters;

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
    const set: SetPart = (key, value) => {
      if (isActive) {
        setParts((current) => ({ ...current, [key]: value }));
        setPending((current) => withPending(current, [key], false));
      }
    };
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
    const set: SetPart = (key, value) => {
      if (isActive) {
        setParts((current) => ({ ...current, [key]: value }));
        setPending((current) => withPending(current, [key], false));
      }
    };

    setPending((current) => withPending(current, FILTERED_PARTS, true));
    void Promise.all(loadFiltered(read, month, year, previous, { harness, model }, set));

    return () => {
      isActive = false;
    };
  }, [month, year, previous, harness, model, runSql, report]);

  const raw = useMemo((): PackagesRaw => ({ month, year, ...parts }), [month, year, parts]);
  const isLoading = pending.size > 0;

  return { raw, pending, isLoading };
};
