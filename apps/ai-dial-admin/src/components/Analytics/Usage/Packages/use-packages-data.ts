'use client';

import { useEffect, useMemo, useState } from 'react';

import { getPackageCatalog, getSpendingLimitMode } from '@/src/app/[lang]/dashboards/actions';
import { RateLimitSchedule, SpendingLimitMode } from '@/src/models/system-properties';
import { useAnalyticsQuery } from '@/src/components/Analytics/Common/use-analytics-query';
import { getMonth, toDayStartMs } from '@/src/components/Analytics/Usage/Packages/utils';
import {
  BudgetMonth,
  HolderSpend,
  PackageCatalog,
  PackagesParts,
  PackagesRaw,
  SqlFilters,
} from '@/src/components/Analytics/Usage/Packages/models';
import {
  PACKAGES_PAGE,
  buildDailyInstanceSql,
  buildHarnessSql,
  buildHolderNamesSql,
  buildHolderSpendSql,
  buildInstanceUseSql,
  buildModelsSql,
  buildPopulationSql,
  buildRefusalsSql,
} from '@/src/components/Analytics/Usage/Packages/queries';
import { LoadFailureNotice } from '@/src/components/Analytics/Usage/use-load-failure-notice';

const MAX_PAGES = 5;
const KEY_AUTH = 'api_key';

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
  names: null,
  population: null,
  refusals: null,
  limitMode: null,
  models: null,
};

const FILTERED_PARTS: (keyof Parts)[] = [
  'daily',
  'uses',
  'harnesses',
  'holderSpends',
  'pickedHolderSpends',
  'refusals',
];
const SHARED_PARTS: (keyof Parts)[] = ['catalog', 'names', 'population', 'models'];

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

const readLimitMode = async (): Promise<SpendingLimitMode | null> => {
  try {
    return await getSpendingLimitMode();
  } catch {
    return null;
  }
};

const loadShared = (read: Read, month: BudgetMonth, set: SetPart): Promise<unknown>[] => [
  readCatalog().then((catalog) => set('catalog', catalog)),
  readLimitMode().then((mode) => set('limitMode', mode)),
  readPaged(read, (offset) => buildHolderNamesSql(month.startMs, month.endMs, offset), true).then((rows) =>
    set(
      'names',
      rows.map((row) => ({ who: toText(row.who), name: toText(row.name) })).filter((row) => row.name),
    ),
  ),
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

const loadPickedHolders = async (read: Read, month: BudgetMonth, filters: SqlFilters, set: SetPart): Promise<void> => {
  if (filters.harness.length === 0 && filters.model.length === 0) {
    set('pickedHolderSpends', null);
    return;
  }
  const rows = await readPaged(read, (offset) => buildHolderSpendSql(month.startMs, month.endMs, filters, offset));
  set('pickedHolderSpends', toHolderSpends(rows));
};

const loadFiltered = (read: Read, month: BudgetMonth, filters: SqlFilters, set: SetPart): Promise<unknown>[] => [
  readPaged(read, (offset) =>
    buildDailyInstanceSql(month.startMs, month.endMs, month.dayShiftMinutes, filters, offset),
  ).then((rows) =>
    set(
      'daily',
      rows.map((row) => ({
        dayMs: toDayStartMs(month, toMs(row.d)),
        costObject: toText(row.co),
        instance: toText(row.inst),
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
  readPaged(read, (offset) => buildRefusalsSql(month.startMs, month.endMs, filters, offset)).then((rows) =>
    set(
      'refusals',
      rows.map((row) => ({
        costObject: toText(row.co),
        isKey: toText(row.a) === KEY_AUTH,
        who: toText(row.who),
        keyProject: toText(row.p),
        mode: toText(row.m),
        count: toNumber(row.n),
      })),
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
  const [pending, setPending] = useState<Set<keyof Parts>>(
    () => new Set([...SHARED_PARTS, 'limitMode', ...FILTERED_PARTS]),
  );
  const [loadedMonthStartMs, setLoadedMonthStartMs] = useState(monthStartMs);
  const { report, reset } = notice;
  const { harness, model, consumer } = filters;

  // eslint-disable-next-line react-hooks/exhaustive-deps -- a refresh re-reads the clock, so today's day moves on
  const month = useMemo(() => getMonth(monthStartMs, Date.now(), schedule), [monthStartMs, schedule, refreshToken]);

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
    const keys: (keyof Parts)[] = [...SHARED_PARTS, 'limitMode'];

    reset();
    setPending((current) => withPending(current, keys, true));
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
    void Promise.all(loadFiltered(read, month, { harness, model, consumer }, set));

    return () => {
      isActive = false;
    };
  }, [month, harness, model, consumer, runSql, report]);

  const raw = useMemo((): PackagesRaw => ({ month, ...parts }), [month, parts]);
  const isLoading = pending.size > 0;

  return { raw, pending, isLoading };
};
