import { describe, expect, test } from 'vitest';

import {
  ConsumerKind,
  LimitUseBand,
  PackagesFilterField,
  PackagesFilters,
  PackagesParts,
  PackagesRaw,
  RiskLevel,
  SpendSplit,
} from '@/src/components/Analytics/Usage/Packages/models';
import { REST_GROUP } from '@/src/components/Analytics/Usage/Packages/constants';
import {
  DAY_MS,
  MID_NOVEMBER,
  NOVEMBER_START,
  UTC_SCHEDULE,
  assignment,
  catalog,
  currentMonth,
  emptyRaw,
  personRule,
  policy,
} from '@/src/components/Analytics/Usage/Packages/tests/fixtures';
import { buildFilterOptions, buildPackagesView, getPartsLoading } from '@/src/components/Analytics/Usage/Packages/view';
import { getYear } from '@/src/components/Analytics/Usage/Packages/utils';

const NO_FILTERS: PackagesFilters = {
  [PackagesFilterField.CostObject]: [],
  [PackagesFilterField.Budget]: [],
};

const filtersWith = (field: PackagesFilterField, values: string[]): PackagesFilters => ({
  ...NO_FILTERS,
  [field]: values,
});

const loadedRaw = (): PackagesRaw => ({
  ...emptyRaw(currentMonth()),
  catalog: catalog({
    policies: [policy(), policy({ path: 'policies/shared', per: [] })],
    assignments: [
      assignment({ path: 'alpha/people', subject: [personRule('a@x', 'b@x')] }),
      assignment({ path: 'beta/pool', policy: 'policies/shared' }),
    ],
    keys: [{ name: 'bot', policy: 'policies/team', costObject: 'beta' }],
  }),
  daily: {
    [SpendSplit.Kind]: [
      { dayMs: NOVEMBER_START, costObject: 'alpha', instance: 'alpha/people', group: ConsumerKind.People, spend: 30 },
      {
        dayMs: NOVEMBER_START + DAY_MS,
        costObject: 'beta',
        instance: 'beta/pool',
        group: ConsumerKind.Apps,
        spend: 20,
      },
    ],
  },
  uses: [
    { costObject: 'alpha', instance: 'alpha/people', users: 2, spend: 30 },
    { costObject: 'beta', instance: 'beta/pool', users: 4, spend: 20 },
  ],
  holderSpends: [
    { costObject: 'alpha', instance: 'alpha/people', who: 'user-a-0000', spend: 100, firstMs: NOVEMBER_START },
    { costObject: 'alpha', instance: 'alpha/people', who: 'user-b-0000', spend: 5, firstMs: NOVEMBER_START },
    { costObject: 'beta', instance: 'beta/pool', who: 'user-c', spend: 50, firstMs: NOVEMBER_START },
  ],
  limitHits: [
    { costObject: 'alpha', who: 'user-a', firstMs: NOVEMBER_START + 2 * DAY_MS + 3600000 },
    { costObject: 'beta', who: 'user-a', firstMs: NOVEMBER_START + 5 * DAY_MS },
    { costObject: 'beta', who: 'bot-app', firstMs: NOVEMBER_START + 5 * DAY_MS },
  ],
  population: [],
  yearSpend: [
    { monthIndex: 6, costObject: 'alpha', instance: 'alpha/people', spend: 300, firstMs: Date.UTC(2026, 6, 1) },
    { monthIndex: 8, costObject: 'beta', instance: 'beta/pool', spend: 200, firstMs: Date.UTC(2026, 8, 1) },
  ],
  previousMonth: [
    { costObject: 'alpha', instance: 'alpha/people', total: 90, toDate: 40 },
    { costObject: 'beta', instance: 'beta/pool', total: 60, toDate: 10 },
  ],
});

const modelRaw = (models: string[]): PackagesRaw => ({
  ...loadedRaw(),
  daily: {
    [SpendSplit.Model]: models.map((model, index) => ({
      dayMs: NOVEMBER_START,
      costObject: 'alpha',
      instance: 'alpha/people',
      group: model,
      spend: index + 1,
    })),
  },
});

describe('buildPackagesView', () => {
  test('leaves every widget empty until its data arrives', () => {
    expect(buildPackagesView(emptyRaw(currentMonth()), NO_FILTERS, MID_NOVEMBER)).toEqual({
      month: currentMonth(),
      todayDay: 10,
      year: getYear(NOVEMBER_START, MID_NOVEMBER, UTC_SCHEDULE),
      spend: null,
      yearSpend: null,
      previousMonth: null,
      previousYear: null,
      hits: null,
      allocation: null,
      risk: null,
    });
  });

  test('builds the spend line from the daily spend', () => {
    const { spend } = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER);

    expect(spend?.spent).toBe(50);
    expect(spend?.cumulative.slice(0, 3)).toEqual([30, 50, 50]);
    expect(spend?.dailySpend.slice(0, 3)).toEqual([30, 20, 0]);
    expect(
      spend?.groups[SpendSplit.Kind]?.map(({ id, cumulative, daily }) => [
        id,
        cumulative.slice(0, 3),
        daily.slice(0, 3),
      ]),
    ).toEqual([
      [ConsumerKind.People, [30, 30, 30], [30, 0, 0]],
      [ConsumerKind.Apps, [0, 20, 20], [0, 20, 0]],
    ]);
  });

  test('keeps the biggest groups of a split and gathers the rest', () => {
    const models = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', ''];
    const { spend } = buildPackagesView(modelRaw(models), NO_FILTERS, MID_NOVEMBER);

    const groups = spend?.groups[SpendSplit.Model] ?? [];

    expect(groups.map(({ id }) => id)).toEqual(['m6', 'm5', 'm4', 'm3', 'm2', REST_GROUP]);
    expect(groups.at(-1)?.daily[0]).toBe(8);
    expect(spend?.spent).toBe(28);
  });

  test('groups the day totals and only the splits that have loaded', () => {
    const { spend } = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER);

    expect(Object.keys(spend?.groups ?? {})).toEqual([SpendSplit.Cost, SpendSplit.Kind]);
    expect(spend?.groups[SpendSplit.Cost]?.[0].daily.slice(0, 3)).toEqual([30, 20, 0]);
  });

  test('sums the allocation of every shown grant', () => {
    const { allocation } = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER);

    expect(allocation?.allocated).toBe(400);
    expect(allocation?.grants.map((row) => row.id)).toEqual(['alpha/people', 'beta/pool', 'beta/key:bot']);
  });

  test('sums the year spend and carries its daily pace on to the year end', () => {
    const { yearSpend } = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER);
    const paceDays = (MID_NOVEMBER - Date.UTC(2026, 6, 1)) / DAY_MS;
    const restDays = (Date.UTC(2027, 0, 1) - MID_NOVEMBER) / DAY_MS;

    expect(yearSpend?.spent).toBe(500);
    expect(yearSpend?.forecast).toBeCloseTo(500 + (500 / paceDays) * restDays);
    expect(yearSpend?.monthlySpend).toEqual([0, 0, 0, 0, 0, 0, 300, 0, 200, 0, 0]);
    expect(yearSpend?.cumulative.slice(-3)).toEqual([500, 500, 500]);
  });

  test('sums the previous period so far and in full for the comparison', () => {
    const view = buildPackagesView(loadedRaw(), filtersWith(PackagesFilterField.CostObject, ['alpha']), MID_NOVEMBER);

    expect(view.previousMonth).toEqual({ toDate: 40, total: 90 });
    expect(view.previousYear).toBeNull();
  });

  test('places one point per person on a personal grant and one per shared grant', () => {
    const points = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER).risk?.points ?? [];

    expect(points.map(({ id, risk }) => ({ id, risk }))).toEqual([
      { id: 'alpha/people|user-a-0000', risk: RiskLevel.Out },
      { id: 'alpha/people|user-b-0000', risk: RiskLevel.Room },
      { id: 'beta/pool', risk: RiskLevel.Ahead },
    ]);
  });

  test('counts each consumer once, on the first day their limit ran out', () => {
    const hits = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER).hits ?? [];

    expect(hits.slice(0, 7)).toEqual([0, 0, 1, 0, 0, 1, 0]);
    expect(hits).toHaveLength(30);
  });

  test('narrows the limit hits to the picked cost object', () => {
    const hits =
      buildPackagesView(loadedRaw(), filtersWith(PackagesFilterField.CostObject, ['beta']), MID_NOVEMBER).hits ?? [];

    expect(hits[5]).toBe(2);
  });

  test('sorts the risk points into limit-use bands by forecast', () => {
    const limitUse = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER).risk?.limitUse;

    expect(limitUse).toEqual([
      { band: LimitUseBand.Under25, count: 1 },
      { band: LimitUseBand.Under50, count: 0 },
      { band: LimitUseBand.Under75, count: 0 },
      { band: LimitUseBand.Under100, count: 0 },
      { band: LimitUseBand.Over100, count: 2 },
    ]);
  });

  test('measures the pace of a grant from the day it was issued', () => {
    const raw = loadedRaw();
    const issued = {
      ...raw,
      catalog: catalog({
        policies: [policy({ path: 'policies/shared', per: [] })],
        assignments: [
          assignment({ path: 'beta/pool', policy: 'policies/shared', issuedMs: NOVEMBER_START + 8 * DAY_MS }),
        ],
      }),
    };
    const [point] = buildPackagesView(issued, NO_FILTERS, MID_NOVEMBER).risk?.points ?? [];

    expect(point.startDay).toBe(8);
    expect(point.forecastShare).toBeCloseTo(5.5);
  });

  test('narrows every widget to the picked project', () => {
    const view = buildPackagesView(loadedRaw(), filtersWith(PackagesFilterField.CostObject, ['beta']), MID_NOVEMBER);

    expect(view.spend?.spent).toBe(20);
    expect(view.allocation?.grants.map((row) => row.id)).toEqual(['beta/pool', 'beta/key:bot']);
    expect(view.yearSpend?.spent).toBe(200);
    expect(view.risk?.points.map((point) => point.id)).toEqual(['beta/pool']);
  });
});

describe('buildFilterOptions', () => {
  test('offers the projects and grants that appear in the data', () => {
    const options = buildFilterOptions(loadedRaw());

    expect(options[PackagesFilterField.CostObject].map((option) => option.value)).toEqual(['alpha', 'beta']);
    expect(options[PackagesFilterField.Budget].map((option) => option.value)).toEqual([
      'alpha/people',
      'beta/key:bot',
      'beta/pool',
    ]);
  });

  test('offers nothing before anything loads', () => {
    const options = buildFilterOptions(emptyRaw(currentMonth()));

    expect(options[PackagesFilterField.CostObject]).toEqual([]);
    expect(options[PackagesFilterField.Budget]).toEqual([]);
  });
});

describe('getPartsLoading', () => {
  const loading = (...parts: (keyof PackagesParts)[]) => getPartsLoading(new Set(parts));

  test('marks each widget busy only while its own data loads', () => {
    expect(loading('daily')).toEqual({
      isSpendLoading: true,
      isYearLoading: false,
      isHitsLoading: false,
      isRiskLoading: false,
    });
    expect(loading('yearSpend')).toMatchObject({ isYearLoading: true, isSpendLoading: false });
    expect(loading('limitHits')).toMatchObject({ isHitsLoading: true, isRiskLoading: false });
    expect(loading('holderSpends')).toMatchObject({ isRiskLoading: true, isYearLoading: false });
  });

  test('marks risk busy while the catalog loads', () => {
    expect(loading('catalog')).toMatchObject({ isRiskLoading: true, isSpendLoading: false });
  });
});
