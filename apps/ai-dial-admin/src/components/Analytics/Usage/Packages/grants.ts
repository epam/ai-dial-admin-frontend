import {
  BudgetMonth,
  BudgetGrant,
  CatalogPolicy,
  GrantKind,
  GrantRow,
  HolderCount,
  HolderResolution,
  PackageCatalog,
  Population,
} from '@/src/components/Analytics/Usage/Packages/models';
import { getForecast } from '@/src/components/Analytics/Usage/Packages/utils';
import { SubjectRule, SubjectRuleFunction } from '@/src/models/dial/subject';

export const ALL_MODELS = '*';
export const NO_PACKAGE = '__none__';
export const UNKNOWN_PACKAGE = '__unknown__';

const CAP_KIND = 'cap';
const PACKAGE_MARK = '@';
const PER_SUBJECT = 'subject';
const PER_OBJECT = 'object';
const ROLES_SOURCE = 'roles';
const PERSON_SOURCES = new Set(['sub', 'user_id', 'email', 'preferred_username', 'upn']);

const objectNames = (object: CatalogPolicy['object']): string[] => {
  if (object == null) {
    return [];
  }
  return Array.isArray(object) ? object : [object];
};

export const getPackageLabel = (object: CatalogPolicy['object']): string => {
  const names = objectNames(object).map((name) => (name.startsWith(PACKAGE_MARK) ? name.slice(1) : name));
  if (names.length === 0 || names.includes(ALL_MODELS)) {
    return ALL_MODELS;
  }
  return [...names].sort().join(', ');
};

const getMonthAmount = (policy: CatalogPolicy, month: BudgetMonth): number | null => {
  const { day, month: monthly } = policy.cost ?? {};
  if (monthly != null) {
    return monthly < Number.MAX_SAFE_INTEGER ? monthly : null;
  }
  if (day != null && day < Number.MAX_SAFE_INTEGER) {
    return day * month.daysInMonth;
  }
  return null;
};

const getSlicesPerHolder = (policy: CatalogPolicy): number | null => {
  if (!(policy.per ?? []).includes(PER_OBJECT)) {
    return 1;
  }
  const names = objectNames(policy.object);
  const isCountable = names.every((name) => !name.startsWith(PACKAGE_MARK) && name !== ALL_MODELS);
  return isCountable && names.length > 0 ? names.length : null;
};

const listsPeople = (subject: SubjectRule[]): boolean =>
  subject.length > 0 &&
  subject.every((rule) => rule.function === SubjectRuleFunction.EQUAL && PERSON_SOURCES.has(rule.source));

const folderOf = (path: string): string => (path.includes('/') ? path.slice(0, path.indexOf('/')) : '');

const isExpired = (expiresAt: string | undefined, month: BudgetMonth): boolean =>
  expiresAt != null && new Date(expiresAt).getTime() < month.startMs;

const toGrant = (
  policy: CatalogPolicy,
  instance: string,
  name: string,
  costObject: string,
  subject: SubjectRule[],
  month: BudgetMonth,
  issuedMs: number | null | undefined,
): BudgetGrant => {
  const isPerHolder = (policy.per ?? []).includes(PER_SUBJECT);
  const isPeople = isPerHolder && listsPeople(subject);
  let kind = GrantKind.Group;
  if (!isPerHolder) {
    kind = GrantKind.Shared;
  } else if (isPeople) {
    kind = GrantKind.People;
  }
  return {
    instance,
    name,
    policy: policy.path,
    costObject,
    packageLabel: getPackageLabel(policy.object),
    kind,
    monthAmount: getMonthAmount(policy, month),
    slicesPerHolder: getSlicesPerHolder(policy),
    isPerHolder,
    subject,
    listedHolders: isPeople ? subject.reduce((sum, rule) => sum + (rule.targets?.length ?? 0), 0) : null,
    issuedMs: issuedMs ?? null,
  };
};

export const buildGrants = (catalog: PackageCatalog, month: BudgetMonth): BudgetGrant[] => {
  const budgets = catalog.policies.filter((policy) => policy.kind !== CAP_KIND);
  const byPath = new Map(budgets.map((policy) => [policy.path, policy]));

  const assigned = catalog.assignments.flatMap((assignment) => {
    const policy = assignment.policy ? byPath.get(assignment.policy) : undefined;
    if (policy == null || isExpired(assignment.expiresAt, month)) {
      return [];
    }
    const costObject = assignment.costObject ?? policy.costObject ?? folderOf(assignment.path);
    const subject = assignment.subject?.length ? assignment.subject : (policy.subject ?? []);
    const name = assignment.displayName || policy.displayName || assignment.path;
    return [toGrant(policy, assignment.path, name, costObject, subject, month, assignment.issuedMs)];
  });

  const selfApplying = budgets
    .filter((policy) => (policy.subject?.length ?? 0) > 0 && policy.costObject)
    .map((policy) =>
      toGrant(
        policy,
        policy.path,
        policy.displayName || policy.path,
        policy.costObject ?? '',
        policy.subject ?? [],
        month,
        policy.issuedMs,
      ),
    );

  const keys = catalog.keys.flatMap((key) => {
    const policy = byPath.get(key.policy);
    if (policy == null) {
      return [];
    }
    const instance = `${key.costObject}/key:${key.name}`;
    return [
      {
        ...toGrant(policy, instance, instance, key.costObject, [], month, key.issuedMs),
        kind: GrantKind.Key,
        listedHolders: 1,
      },
    ];
  });

  return [...assigned, ...selfApplying, ...keys];
};

const matchesRule = (rule: SubjectRule, roles: string[]): boolean | null => {
  if (rule.function === SubjectRuleFunction.TRUE) {
    return true;
  }
  if (rule.function === SubjectRuleFunction.FALSE) {
    return false;
  }
  if (rule.source !== ROLES_SOURCE) {
    return null;
  }
  const targets = rule.targets ?? [];
  if (rule.function === SubjectRuleFunction.REGEX) {
    return targets.some((target) => {
      try {
        const pattern = new RegExp(`^(?:${target})$`);
        return roles.some((role) => pattern.test(role));
      } catch {
        return false;
      }
    });
  }
  return targets.some((target) => roles.includes(target));
};

const matchesSubject = (subject: SubjectRule[], roles: string[]): boolean | null => {
  const results = subject.map((rule) => matchesRule(rule, roles));
  if (results.includes(true)) {
    return true;
  }
  return results.includes(null) ? null : false;
};

export const countGroupMembers = (grant: BudgetGrant, population: Population[]): number | null => {
  let count = 0;
  for (const person of population) {
    if (person.costObject !== grant.costObject) {
      continue;
    }
    const isMatch = matchesSubject(grant.subject, person.roles);
    if (isMatch == null) {
      return null;
    }
    if (isMatch) {
      count += 1;
    }
  }
  return count;
};

export const getHolderLimit = (grant: BudgetGrant): number | null =>
  grant.monthAmount != null && grant.slicesPerHolder != null ? grant.monthAmount * grant.slicesPerHolder : null;

const resolveHolders = (grant: BudgetGrant, users: number, members: number | null): HolderResolution => {
  if (grant.kind === GrantKind.Shared) {
    return { holders: 1, holderCount: HolderCount.Exact };
  }
  if (grant.listedHolders != null) {
    return { holders: grant.listedHolders, holderCount: HolderCount.Exact };
  }
  return { holders: Math.max(members ?? 0, users), holderCount: HolderCount.Active };
};

export const buildGrantRow = (
  grant: BudgetGrant,
  users: number,
  spent: number,
  members: number | null,
  month: BudgetMonth,
): GrantRow => {
  const { holders, holderCount } = resolveHolders(grant, users, members);
  const limit = getHolderLimit(grant);
  return {
    id: grant.instance,
    grant,
    holders,
    holderCount,
    users,
    allocated: limit != null && holders != null ? limit * holders : null,
    spent,
    forecast: getForecast([spent], month),
  };
};
