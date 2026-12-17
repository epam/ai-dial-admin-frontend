import {
  DailySpend,
  BudgetMonth,
  AllocationPart,
  BudgetGrant,
  DailyInstanceSpend,
  DailySpendCache,
  InstanceUse,
  Population,
  SpendPart,
  FilterOption,
  FilterOptions,
  GrantKind,
  HolderPoint,
  HolderSpend,
  LimitUseBand,
  LimitUseBucket,
  PackagesFilterField,
  PackagesFilters,
  PackagesParts,
  PartsLoading,
  PackagesRaw,
  PackagesView,
  YearInstanceSpend,
  YearPart,
  PeriodSpend,
  PreviousPart,
  LimitHit,
  BudgetYear,
  RiskLevel,
  SpendGroup,
  QuerySplit,
  SpendSplit,
} from '@/src/components/Analytics/Usage/Packages/models';
import {
  CONSUMER_KINDS,
  COST_GROUP,
  QUERY_SPLITS,
  REST_GROUP,
  SPLIT_TOP_GROUPS,
} from '@/src/components/Analytics/Usage/Packages/constants';
import {
  buildCumulative,
  getDayPosition,
  getForecast,
  getYearForecast,
} from '@/src/components/Analytics/Usage/Packages/utils';
import {
  buildGrantRow,
  buildGrants,
  countGroupMembers,
  getHolderLimit,
} from '@/src/components/Analytics/Usage/Packages/grants';

const USED_UP_SHARE = 0.999;
const MIN_POINT_SPEND = 0.01;

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

const distinct = (values: string[]): string[] => [...new Set(values.filter(Boolean))].sort();

const isPicked = (picked: string[], value: string): boolean => picked.length === 0 || picked.includes(value);

const toOptions = (values: string[]): FilterOption[] => values.map((value) => ({ value, label: value }));

const getRisk = (usedShare: number, forecastShare: number | null): RiskLevel => {
  if (usedShare >= USED_UP_SHARE) {
    return RiskLevel.Out;
  }
  if (forecastShare != null && forecastShare > 1) {
    return RiskLevel.Ahead;
  }
  return RiskLevel.Room;
};

const MIN_PACE_DAYS = 1;

const toPoint = (
  id: string,
  grant: BudgetGrant,
  limit: number,
  spends: HolderSpend[],
  month: BudgetMonth,
  nowMs: number,
): HolderPoint => {
  const spent = sum(spends.map((row) => row.spend));
  const usedShare = spent / limit;
  const startDay = getDayPosition(month, grant.issuedMs ?? month.startMs);
  const nowDay = month.isCurrent ? getDayPosition(month, nowMs) : month.daysInMonth;
  const paceDays = Math.max(nowDay - startDay, MIN_PACE_DAYS);
  const forecastShare = month.isCurrent ? (usedShare / paceDays) * (month.daysInMonth - startDay) : null;
  return {
    id,
    limit,
    spent,
    forecast: forecastShare == null ? null : forecastShare * limit,
    startDay,
    runOutDay: usedShare > 0 ? startDay + paceDays / usedShare : null,
    usedShare,
    forecastShare,
    risk: getRisk(usedShare, forecastShare),
  };
};

const groupByInstance = (rows: HolderSpend[]): Map<string, HolderSpend[]> => {
  const byInstance = new Map<string, HolderSpend[]>();
  rows.forEach((row) => byInstance.set(row.instance, [...(byInstance.get(row.instance) ?? []), row]));
  return byInstance;
};

const buildPoints = (
  grants: BudgetGrant[],
  holderSpends: HolderSpend[],
  month: BudgetMonth,
  nowMs: number,
): HolderPoint[] => {
  const byInstance = groupByInstance(holderSpends);
  return grants
    .flatMap((grant) => {
      const limit = getHolderLimit(grant);
      const spends = byInstance.get(grant.instance) ?? [];
      if (limit == null || limit <= 0 || spends.length === 0) {
        return [];
      }
      if (grant.kind === GrantKind.Shared || grant.kind === GrantKind.Key) {
        return [toPoint(grant.instance, grant, limit, spends, month, nowMs)];
      }
      return spends.map((row) => toPoint(`${grant.instance}|${row.who}`, grant, limit, [row], month, nowMs));
    })
    .filter((point) => point.spent >= MIN_POINT_SPEND);
};

const BAND_CEILING: Record<LimitUseBand, number> = {
  [LimitUseBand.Under25]: 0.25,
  [LimitUseBand.Under50]: 0.5,
  [LimitUseBand.Under75]: 0.75,
  [LimitUseBand.Under100]: 1,
  [LimitUseBand.Over100]: Number.POSITIVE_INFINITY,
};

const buildLimitUse = (points: HolderPoint[]): LimitUseBucket[] => {
  const bands = Object.values(LimitUseBand);
  const shares = points.map((point) => point.forecastShare ?? point.usedShare);
  return bands.map((band, index) => {
    const floor = index === 0 ? Number.NEGATIVE_INFINITY : BAND_CEILING[bands[index - 1]];
    return { band, count: shares.filter((share) => share > floor && share <= BAND_CEILING[band]).length };
  });
};

const buildDailyCumulative = (daily: DailyInstanceSpend[], month: BudgetMonth): number[] => {
  const perDay = new Map<number, number>();
  daily.forEach((row) => perDay.set(row.dayMs, (perDay.get(row.dayMs) ?? 0) + row.spend));
  const days: DailySpend[] = [...perDay.entries()].map(([dayMs, spend]) => ({ dayMs, spend, requests: 0 }));
  return buildCumulative(days, month);
};

const toDaily = (cumulative: number[]): number[] =>
  cumulative.map((value, index) => value - (cumulative[index - 1] ?? 0));

const rankGroups = (rows: DailyInstanceSpend[], split: QuerySplit): string[] => {
  if (split === SpendSplit.Kind) {
    return CONSUMER_KINDS;
  }
  const totals = new Map<string, number>();
  rows
    .filter((row) => row.group !== '')
    .forEach((row) => totals.set(row.group, (totals.get(row.group) ?? 0) + row.spend));
  return [...totals.entries()].sort((left, right) => right[1] - left[1]).map(([group]) => group);
};

const buildGroups = (rows: DailyInstanceSpend[], split: QuerySplit, month: BudgetMonth): SpendGroup[] => {
  const ranked = rankGroups(rows, split);
  const top = new Set(ranked.slice(0, SPLIT_TOP_GROUPS));
  const groupOf = (row: DailyInstanceSpend): string => (top.has(row.group) ? row.group : REST_GROUP);
  const hasRest = rows.some((row) => groupOf(row) === REST_GROUP);
  const ids = [...top, ...(hasRest ? [REST_GROUP] : [])];
  return ids.map((id) => {
    const cumulative = buildDailyCumulative(
      rows.filter((row) => groupOf(row) === id),
      month,
    );
    return { id, cumulative, daily: toDaily(cumulative) };
  });
};

const buildSpendPart = (daily: DailySpendCache, month: BudgetMonth): SpendPart | null => {
  const loaded = QUERY_SPLITS.filter((split) => daily[split] != null);
  if (loaded.length === 0) {
    return null;
  }
  const cumulative = buildDailyCumulative(daily[loaded[0]] ?? [], month);
  const dailySpend = toDaily(cumulative);
  return {
    cumulative,
    forecast: getForecast(cumulative, month),
    spent: cumulative[cumulative.length - 1] ?? 0,
    dailySpend,
    groups: {
      [SpendSplit.Cost]: [{ id: COST_GROUP, cumulative, daily: dailySpend }],
      ...Object.fromEntries(loaded.map((split) => [split, buildGroups(daily[split] ?? [], split, month)])),
    },
  };
};

const buildAllocationPart = (
  grants: BudgetGrant[],
  uses: InstanceUse[],
  population: Population[],
  month: BudgetMonth,
): AllocationPart => {
  const useOf = new Map(uses.map((row) => [row.instance, row]));
  const grantRows = grants.map((grant) =>
    buildGrantRow(
      grant,
      useOf.get(grant.instance)?.users ?? 0,
      useOf.get(grant.instance)?.spend ?? 0,
      grant.kind === GrantKind.Group ? countGroupMembers(grant, population) : null,
      month,
    ),
  );
  return {
    grants: grantRows,
    allocated: sum(grantRows.map((row) => row.allocated ?? 0)),
  };
};

const buildYearPart = (rows: YearInstanceSpend[], year: BudgetYear, nowMs: number): YearPart => {
  const spent = sum(rows.map((row) => row.spend));
  const firstMs = rows.length > 0 ? Math.min(...rows.map((row) => row.firstMs)) : null;
  const monthlySpend = new Array<number>(year.elapsedMonths).fill(0);
  rows.forEach((row) => {
    if (row.monthIndex < year.elapsedMonths) {
      monthlySpend[row.monthIndex] += row.spend;
    }
  });
  let total = 0;
  const cumulative = monthlySpend.map((spend) => (total += spend));
  return { spent, forecast: getYearForecast(spent, firstMs, year, nowMs), monthlySpend, cumulative };
};

const countHitsByDay = (hits: LimitHit[], month: BudgetMonth): number[] => {
  const firstOf = new Map<string, number>();
  hits.forEach((hit) => firstOf.set(hit.who, Math.min(firstOf.get(hit.who) ?? hit.firstMs, hit.firstMs)));
  const perDay = new Array<number>(month.daysInMonth).fill(0);
  firstOf.forEach((firstMs) => {
    perDay[Math.min(Math.floor(getDayPosition(month, firstMs)), month.daysInMonth - 1)] += 1;
  });
  return perDay;
};

const buildPreviousPart = (rows: PeriodSpend[]): PreviousPart => ({
  toDate: sum(rows.map((row) => row.toDate)),
  total: sum(rows.map((row) => row.total)),
});

export const buildPackagesView = (raw: PackagesRaw, filters: PackagesFilters, nowMs = Date.now()): PackagesView => {
  const { month, year, catalog } = raw;
  const grants = catalog ? buildGrants(catalog, month) : null;
  const isRowShown = (costObject: string, instance: string): boolean =>
    isPicked(filters[PackagesFilterField.CostObject], costObject) &&
    isPicked(filters[PackagesFilterField.Budget], instance);

  const isGrantShown = (grant: BudgetGrant): boolean =>
    isPicked(filters[PackagesFilterField.CostObject], grant.costObject) &&
    isPicked(filters[PackagesFilterField.Budget], grant.instance);

  const shownGrants = grants?.filter(isGrantShown) ?? null;
  const shownRows = <T extends { costObject: string; instance: string }>(rows: T[] | null): T[] | null =>
    rows != null ? rows.filter((row) => isRowShown(row.costObject, row.instance)) : null;

  const daily = raw.daily
    ? Object.fromEntries(Object.entries(raw.daily).map(([split, rows]) => [split, shownRows(rows) ?? []]))
    : null;
  const uses = shownRows(raw.uses);
  const holderSpends = shownRows(raw.holderSpends);
  const yearRows = shownRows(raw.yearSpend);
  const previousMonthRows = shownRows(raw.previousMonth);
  const previousYearRows = shownRows(raw.previousYear);

  const points = shownGrants && holderSpends ? buildPoints(shownGrants, holderSpends, month, nowMs) : null;

  return {
    month,
    todayDay: month.isCurrent ? getDayPosition(month, nowMs) : null,
    year,
    spend: daily ? buildSpendPart(daily, month) : null,
    yearSpend: yearRows ? buildYearPart(yearRows, year, nowMs) : null,
    previousMonth: previousMonthRows ? buildPreviousPart(previousMonthRows) : null,
    previousYear: previousYearRows ? buildPreviousPart(previousYearRows) : null,
    hits: raw.limitHits
      ? countHitsByDay(
          raw.limitHits.filter((hit) => isPicked(filters[PackagesFilterField.CostObject], hit.costObject)),
          month,
        )
      : null,
    allocation:
      shownGrants && uses && raw.population ? buildAllocationPart(shownGrants, uses, raw.population, month) : null,
    risk: points ? { points, limitUse: buildLimitUse(points) } : null,
  };
};

export const buildFilterOptions = (raw: PackagesRaw): FilterOptions => {
  const grants = raw.catalog ? buildGrants(raw.catalog, raw.month) : [];
  return {
    [PackagesFilterField.CostObject]: toOptions(
      distinct([...grants.map((grant) => grant.costObject), ...(raw.uses ?? []).map((row) => row.costObject)]),
    ),
    [PackagesFilterField.Budget]: grants
      .map((grant) => ({ value: grant.instance, label: grant.name }))
      .sort((left, right) => left.label.localeCompare(right.label)),
  };
};

export const getPartsLoading = (pending: Set<keyof PackagesParts>): PartsLoading => {
  const isCatalogLoading = pending.has('catalog');
  return {
    isSpendLoading: pending.has('daily'),
    isYearLoading: pending.has('yearSpend'),
    isHitsLoading: pending.has('limitHits'),
    isRiskLoading: isCatalogLoading || pending.has('holderSpends'),
  };
};
