import {
  BudgetMonth,
  CatalogAssignment,
  CatalogPolicy,
  PackageCatalog,
  PackagesRaw,
} from '@/src/components/Analytics/Usage/Packages/models';
import { getMonth, getYear } from '@/src/components/Analytics/Usage/Packages/utils';
import { DEFAULT_RATE_LIMIT_SCHEDULE } from '@/src/components/SystemProperties/constants';
import { SubjectRule, SubjectRuleFunction } from '@/src/models/dial/subject';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const NOVEMBER_START = Date.UTC(2026, 10, 1);
export const MID_NOVEMBER = NOVEMBER_START + 10 * DAY_MS;

export const UTC_SCHEDULE = DEFAULT_RATE_LIMIT_SCHEDULE;

export const currentMonth = (): BudgetMonth => getMonth(NOVEMBER_START, MID_NOVEMBER, UTC_SCHEDULE);
export const pastMonth = (): BudgetMonth => getMonth(NOVEMBER_START, Date.UTC(2026, 11, 5), UTC_SCHEDULE);

export const roleRule = (...targets: string[]): SubjectRule => ({
  source: 'roles',
  function: SubjectRuleFunction.EQUAL,
  targets,
});

export const personRule = (...targets: string[]): SubjectRule => ({
  source: 'email',
  function: SubjectRuleFunction.EQUAL,
  targets,
});

export const policy = (overrides: Partial<CatalogPolicy> = {}): CatalogPolicy => ({
  path: 'policies/team',
  object: ['@coding'],
  per: ['subject'],
  cost: { month: 100 },
  ...overrides,
});

export const assignment = (overrides: Partial<CatalogAssignment> = {}): CatalogAssignment => ({
  path: 'alpha/team',
  policy: 'policies/team',
  subject: [roleRule('dev')],
  ...overrides,
});

export const catalog = (overrides: Partial<PackageCatalog> = {}): PackageCatalog => ({
  policies: [policy()],
  assignments: [assignment()],
  keys: [],
  ...overrides,
});

export const emptyRaw = (month: BudgetMonth): PackagesRaw => ({
  month,
  year: getYear(month.startMs, month.isCurrent ? MID_NOVEMBER : Date.UTC(2026, 11, 5), UTC_SCHEDULE),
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
});
