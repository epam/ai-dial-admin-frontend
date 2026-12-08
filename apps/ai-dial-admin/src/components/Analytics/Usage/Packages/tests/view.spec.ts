import { describe, expect, test } from 'vitest';

import {
  ConsumerKind,
  LimitMode,
  LimitUseBand,
  PackagesFilterField,
  PackagesFilters,
  PackagesParts,
  PackagesRaw,
  RiskLevel,
} from '@/src/components/Analytics/Usage/Packages/models';
import {
  DAY_MS,
  MID_NOVEMBER,
  NOVEMBER_START,
  assignment,
  catalog,
  currentMonth,
  emptyRaw,
  personRule,
  policy,
} from '@/src/components/Analytics/Usage/Packages/tests/fixtures';
import { buildFilterOptions, buildPackagesView, getPartsLoading } from '@/src/components/Analytics/Usage/Packages/view';
import { SpendingLimitMode } from '@/src/models/system-properties';

const NO_FILTERS: PackagesFilters = {
  [PackagesFilterField.CostObject]: [],
  [PackagesFilterField.Budget]: [],
  [PackagesFilterField.Consumer]: [],
  [PackagesFilterField.Harness]: [],
  [PackagesFilterField.Model]: [],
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
  daily: [
    { dayMs: NOVEMBER_START, costObject: 'alpha', instance: 'alpha/people', spend: 30 },
    { dayMs: NOVEMBER_START + DAY_MS, costObject: 'beta', instance: 'beta/pool', spend: 20 },
  ],
  uses: [
    { costObject: 'alpha', instance: 'alpha/people', users: 2, spend: 30 },
    { costObject: 'beta', instance: 'beta/pool', users: 4, spend: 20 },
  ],
  holderSpends: [
    { costObject: 'alpha', instance: 'alpha/people', who: 'user-a-0000', spend: 100, firstMs: NOVEMBER_START },
    { costObject: 'alpha', instance: 'alpha/people', who: 'user-b-0000', spend: 5, firstMs: NOVEMBER_START },
    { costObject: 'beta', instance: 'beta/pool', who: 'user-c', spend: 50, firstMs: NOVEMBER_START },
  ],
  names: [{ who: 'user-a-0000', name: 'Alice' }],
  population: [],
  refusals: [
    { costObject: 'alpha', isKey: false, who: 'user-a', keyProject: 'alpha', mode: LimitMode.Enforce, count: 3 },
    { costObject: 'alpha', isKey: false, who: 'user-b', keyProject: 'alpha', mode: LimitMode.Shadow, count: 2 },
    { costObject: 'beta', isKey: true, who: '', keyProject: 'bot-app', mode: LimitMode.Enforce, count: 1 },
    { costObject: 'beta', isKey: true, who: '', keyProject: 'eval-app', mode: LimitMode.Shadow, count: 4 },
  ],
  harnesses: [{ harness: 'cli', costObject: 'alpha', instance: 'alpha/people', spend: 30 }],
  models: ['gpt'],
  limitMode: SpendingLimitMode.Shadow,
});

describe('buildPackagesView', () => {
  test('leaves every widget empty until its data arrives', () => {
    expect(buildPackagesView(emptyRaw(currentMonth()), NO_FILTERS, MID_NOVEMBER)).toEqual({
      month: currentMonth(),
      todayDay: 10,
      limitMode: null,
      spend: null,
      allocation: null,
      refusal: null,
      risk: null,
    });
  });

  test('builds the spend line from the daily spend', () => {
    const { spend } = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER);

    expect(spend?.spent).toBe(50);
    expect(spend?.cumulative.slice(0, 3)).toEqual([30, 50, 50]);
    expect(spend?.dailySpend.slice(0, 3)).toEqual([30, 20, 0]);
  });

  test('sums the allocation of every shown grant', () => {
    const { allocation } = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER);

    expect(allocation).toMatchObject({ allocated: 400, activeAllocated: 0, hasUnknownAllocation: false });
    expect(allocation?.grants.map((row) => row.id)).toEqual(['alpha/people', 'beta/pool', 'beta/key:bot']);
  });

  test('counts refusals, trial refusals and who was refused, an app by the project of its key', () => {
    expect(buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER).refusal).toEqual({
      refusals: 10,
      trialRefusals: 6,
      refusedPeople: 2,
      refusedApps: 2,
      refusedCostObjects: 2,
    });
  });

  test('places one point per person on a personal grant and one per shared grant', () => {
    const points = buildPackagesView(loadedRaw(), NO_FILTERS, MID_NOVEMBER).risk?.points ?? [];

    expect(points.map(({ id, name, risk }) => ({ id, name, risk }))).toEqual([
      { id: 'alpha/people|user-a-0000', name: 'Alice', risk: RiskLevel.Out },
      { id: 'alpha/people|user-b-0000', name: 'user-b-0', risk: RiskLevel.Room },
      { id: 'beta/pool', name: 'beta/pool', risk: RiskLevel.Ahead },
    ]);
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
    expect(view.refusal?.refusals).toBe(5);
    expect(view.risk?.points.map((point) => point.id)).toEqual(['beta/pool']);
  });

  test('keeps only app keys when apps are the picked consumer', () => {
    const view = buildPackagesView(
      loadedRaw(),
      filtersWith(PackagesFilterField.Consumer, [ConsumerKind.Apps]),
      MID_NOVEMBER,
    );

    expect(view.allocation?.grants.map((row) => row.id)).toEqual(['beta/key:bot']);
  });

  test('waits for the narrowed spend before placing risk points under a model filter', () => {
    const filters = filtersWith(PackagesFilterField.Model, ['gpt']);

    expect(buildPackagesView(loadedRaw(), filters, MID_NOVEMBER).risk).toBeNull();

    const narrowed = {
      ...loadedRaw(),
      pickedHolderSpends: [
        { costObject: 'beta', instance: 'beta/pool', who: 'user-c', spend: 10, firstMs: NOVEMBER_START },
      ],
    };
    const points = buildPackagesView(narrowed, filters, MID_NOVEMBER).risk?.points ?? [];

    expect(points.map(({ id, pickedShare }) => ({ id, pickedShare }))).toEqual([{ id: 'beta/pool', pickedShare: 0.2 }]);
  });
});

describe('buildFilterOptions', () => {
  test('offers the projects, grants, harnesses and models that appear in the data', () => {
    const options = buildFilterOptions(loadedRaw());

    expect(options[PackagesFilterField.CostObject].map((option) => option.value)).toEqual(['alpha', 'beta']);
    expect(options[PackagesFilterField.Budget].map((option) => option.value)).toEqual([
      'alpha/people',
      'beta/key:bot',
      'beta/pool',
    ]);
    expect(options[PackagesFilterField.Harness]).toEqual([{ value: 'cli', label: 'cli' }]);
    expect(options[PackagesFilterField.Model]).toEqual([{ value: 'gpt', label: 'gpt' }]);
  });

  test('offers only the consumer kinds before anything loads', () => {
    const options = buildFilterOptions(emptyRaw(currentMonth()));

    expect(options[PackagesFilterField.CostObject]).toEqual([]);
    expect(options[PackagesFilterField.Consumer].map((option) => option.value)).toEqual(Object.values(ConsumerKind));
  });
});

describe('getPartsLoading', () => {
  const loading = (...parts: (keyof PackagesParts)[]) => getPartsLoading(new Set(parts));

  test('marks each widget busy only while its own data loads', () => {
    expect(loading('daily')).toEqual({
      isSpendLoading: true,
      isAllocationLoading: false,
      isRefusalLoading: false,
      isRiskLoading: false,
    });
    expect(loading('refusals')).toMatchObject({ isRefusalLoading: true, isSpendLoading: false });
    expect(loading('pickedHolderSpends')).toMatchObject({ isRiskLoading: true, isAllocationLoading: false });
  });

  test('marks allocation and risk busy while the catalog loads', () => {
    expect(loading('catalog')).toMatchObject({ isAllocationLoading: true, isRiskLoading: true, isSpendLoading: false });
  });
});
