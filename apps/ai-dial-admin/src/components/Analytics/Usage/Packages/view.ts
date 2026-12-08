import {
  DailySpend,
  BudgetMonth,
  AllocationPart,
  BudgetGrant,
  ConsumerKind,
  DailyInstanceSpend,
  InstanceUse,
  Population,
  RefusalPart,
  SpendPart,
  FilterOption,
  FilterOptions,
  GrantKind,
  HolderCount,
  HolderPoint,
  HolderSpend,
  LimitUseBand,
  LimitUseBucket,
  LimitMode,
  PackagesFilterField,
  PackagesFilters,
  PackagesParts,
  PartsLoading,
  PackagesRaw,
  PackagesView,
  RefusalUse,
  RiskLevel,
} from '@/src/components/Analytics/Usage/Packages/models';
import { buildCumulative, getDayPosition, getForecast } from '@/src/components/Analytics/Usage/Packages/utils';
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

const getConsumerKind = (grant: BudgetGrant): ConsumerKind =>
  grant.kind === GrantKind.Key ? ConsumerKind.Apps : ConsumerKind.People;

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
  name: string,
  grant: BudgetGrant,
  limit: number,
  spends: HolderSpend[],
  pickedSpend: number | null,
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
    name,
    grantName: grant.name,
    packageLabel: grant.packageLabel,
    limit,
    spent,
    forecast: forecastShare == null ? null : forecastShare * limit,
    startDay,
    runOutDay: usedShare > 0 ? startDay + paceDays / usedShare : null,
    usedShare,
    forecastShare,
    pickedShare: pickedSpend == null || spent <= 0 ? null : Math.min(pickedSpend / spent, 1),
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
  pickedSpends: HolderSpend[] | null,
  names: Map<string, string>,
  month: BudgetMonth,
  nowMs: number,
): HolderPoint[] => {
  const byInstance = groupByInstance(holderSpends);
  const pickedByInstance = pickedSpends ? groupByInstance(pickedSpends) : null;
  return grants
    .flatMap((grant) => {
      const limit = getHolderLimit(grant);
      const spends = byInstance.get(grant.instance) ?? [];
      const picked = pickedByInstance?.get(grant.instance) ?? null;
      const isLeftOut = pickedByInstance != null && picked == null;
      if (limit == null || limit <= 0 || spends.length === 0 || isLeftOut) {
        return [];
      }
      if (grant.kind === GrantKind.Shared || grant.kind === GrantKind.Key) {
        const pickedSpend = picked ? sum(picked.map((row) => row.spend)) : null;
        return [toPoint(grant.instance, grant.name, grant, limit, spends, pickedSpend, month, nowMs)];
      }
      const pickedOf = picked ? new Map(picked.map((row) => [row.who, row.spend])) : null;
      return spends
        .filter((row) => pickedOf == null || pickedOf.has(row.who))
        .map((row) =>
          toPoint(
            `${grant.instance}|${row.who}`,
            names.get(row.who) ?? row.who.slice(0, 8),
            grant,
            limit,
            [row],
            pickedOf?.get(row.who) ?? null,
            month,
            nowMs,
          ),
        );
    })
    .filter((point) => point.spent >= MIN_POINT_SPEND);
};

const countPeople = (refusals: RefusalUse[]): number =>
  new Set(refusals.filter((row) => !row.isKey).map((row) => row.who)).size;

const countApps = (refusals: RefusalUse[]): number =>
  new Set(refusals.filter((row) => row.isKey).map((row) => row.keyProject || row.costObject)).size;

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

const buildSpendPart = (daily: DailyInstanceSpend[], month: BudgetMonth): SpendPart => {
  const perDay = new Map<number, number>();
  daily.forEach((row) => perDay.set(row.dayMs, (perDay.get(row.dayMs) ?? 0) + row.spend));
  const days: DailySpend[] = [...perDay.entries()].map(([dayMs, spend]) => ({ dayMs, spend, requests: 0 }));
  const cumulative = buildCumulative(days, month);
  return {
    cumulative,
    forecast: getForecast(cumulative, month),
    spent: cumulative[cumulative.length - 1] ?? 0,
    dailySpend: cumulative.map((value, index) => value - (cumulative[index - 1] ?? 0)),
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
    activeAllocated: sum(grantRows.map((row) => (row.holderCount === HolderCount.Active ? (row.allocated ?? 0) : 0))),
    hasUnknownAllocation: grantRows.some((row) => row.allocated == null),
  };
};

const buildRefusalPart = (refusals: RefusalUse[]): RefusalPart => ({
  refusals: sum(refusals.map((row) => row.count)),
  trialRefusals: sum(refusals.filter((row) => row.mode !== LimitMode.Enforce).map((row) => row.count)),
  refusedPeople: countPeople(refusals),
  refusedApps: countApps(refusals),
  refusedCostObjects: new Set(refusals.map((row) => row.costObject)).size,
});

export const buildPackagesView = (raw: PackagesRaw, filters: PackagesFilters, nowMs = Date.now()): PackagesView => {
  const { month, catalog } = raw;
  const grants = catalog ? buildGrants(catalog, month) : null;
  const isRowShown = (costObject: string, instance: string): boolean =>
    isPicked(filters[PackagesFilterField.CostObject], costObject) &&
    isPicked(filters[PackagesFilterField.Budget], instance);

  const isGrantShown = (grant: BudgetGrant): boolean =>
    isPicked(filters[PackagesFilterField.CostObject], grant.costObject) &&
    isPicked(filters[PackagesFilterField.Budget], grant.instance) &&
    isPicked(filters[PackagesFilterField.Consumer], getConsumerKind(grant));

  const shownGrants = grants?.filter(isGrantShown) ?? null;
  const shownRows = <T extends { costObject: string; instance: string }>(rows: T[] | null): T[] | null =>
    rows != null ? rows.filter((row) => isRowShown(row.costObject, row.instance)) : null;

  const daily = shownRows(raw.daily);
  const uses = shownRows(raw.uses);
  const holderSpends = shownRows(raw.holderSpends);

  const isNarrowed = filters[PackagesFilterField.Harness].length > 0 || filters[PackagesFilterField.Model].length > 0;
  const pickedSpends = isNarrowed ? shownRows(raw.pickedHolderSpends) : null;
  const hasPicked = !isNarrowed || pickedSpends != null;

  const points =
    shownGrants && holderSpends && raw.names && hasPicked
      ? buildPoints(
          shownGrants,
          holderSpends,
          pickedSpends,
          new Map(raw.names.map((row) => [row.who, row.name])),
          month,
          nowMs,
        )
      : null;

  return {
    month,
    todayDay: month.isCurrent ? getDayPosition(month, nowMs) : null,
    limitMode: raw.limitMode,
    spend: daily ? buildSpendPart(daily, month) : null,
    allocation:
      shownGrants && uses && raw.population ? buildAllocationPart(shownGrants, uses, raw.population, month) : null,
    refusal: raw.refusals
      ? buildRefusalPart(
          raw.refusals.filter((row) => isPicked(filters[PackagesFilterField.CostObject], row.costObject)),
        )
      : null,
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
    [PackagesFilterField.Consumer]: toOptions(Object.values(ConsumerKind)),
    [PackagesFilterField.Harness]: toOptions(distinct((raw.harnesses ?? []).map((row) => row.harness))),
    [PackagesFilterField.Model]: toOptions(raw.models ?? []),
  };
};

export const getPartsLoading = (pending: Set<keyof PackagesParts>): PartsLoading => {
  const isCatalogLoading = pending.has('catalog');
  return {
    isSpendLoading: pending.has('daily'),
    isAllocationLoading: isCatalogLoading || pending.has('uses') || pending.has('population'),
    isRefusalLoading: pending.has('refusals'),
    isRiskLoading:
      isCatalogLoading || pending.has('holderSpends') || pending.has('pickedHolderSpends') || pending.has('names'),
  };
};
