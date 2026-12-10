import { describe, expect, test } from 'vitest';

import {
  buildGrantRow,
  buildGrants,
  countGroupMembers,
  getHolderLimit,
  getPackageLabel,
} from '@/src/components/Analytics/Usage/Packages/grants';
import { GrantKind, HolderCount } from '@/src/components/Analytics/Usage/Packages/models';
import {
  assignment,
  catalog,
  pastMonth,
  personRule,
  policy,
  roleRule,
} from '@/src/components/Analytics/Usage/Packages/tests/fixtures';
import { SubjectRuleFunction } from '@/src/models/dial/subject';

const month = pastMonth();

describe('getPackageLabel', () => {
  test('names the packages without their mark, sorted', () => {
    expect(getPackageLabel(['@writing', '@coding'])).toBe('coding, writing');
  });

  test('reads a missing object or a wildcard as every model', () => {
    expect(getPackageLabel(undefined)).toBe('*');
    expect(getPackageLabel(['@coding', '*'])).toBe('*');
  });
});

describe('buildGrants', () => {
  test('turns an assignment into a grant in the folder it lives in', () => {
    const [grant] = buildGrants(catalog({ assignments: [assignment({ issuedMs: 42 })] }), month);

    expect(grant).toMatchObject({
      instance: 'alpha/team',
      costObject: 'alpha',
      kind: GrantKind.Group,
      monthAmount: 100,
      slicesPerHolder: 1,
      packageLabel: 'coding',
      issuedMs: 42,
    });
  });

  test('skips caps, expired assignments and assignments of unknown policies', () => {
    const grants = buildGrants(
      catalog({
        policies: [policy(), policy({ path: 'policies/cap', kind: 'cap' })],
        assignments: [
          assignment({ path: 'alpha/expired', expiresAt: '2026-10-01T00:00:00Z' }),
          assignment({ path: 'alpha/capped', policy: 'policies/cap' }),
          assignment({ path: 'alpha/orphan', policy: 'policies/missing' }),
        ],
      }),
      month,
    );

    expect(grants).toEqual([]);
  });

  test('classifies grants by who holds them', () => {
    const grants = buildGrants(
      catalog({
        policies: [policy(), policy({ path: 'policies/shared', per: [] })],
        assignments: [
          assignment({ path: 'alpha/people', subject: [personRule('a@x', 'b@x')] }),
          assignment({ path: 'alpha/pool', policy: 'policies/shared' }),
        ],
        keys: [{ name: 'bot', policy: 'policies/team', costObject: 'beta' }],
      }),
      month,
    );

    expect(grants.map(({ instance, kind, listedHolders }) => ({ instance, kind, listedHolders }))).toEqual([
      { instance: 'alpha/people', kind: GrantKind.People, listedHolders: 2 },
      { instance: 'alpha/pool', kind: GrantKind.Shared, listedHolders: null },
      { instance: 'beta/key:bot', kind: GrantKind.Key, listedHolders: 1 },
    ]);
  });

  test('adds a policy that names its own subject and cost object', () => {
    const grants = buildGrants(
      catalog({
        policies: [policy({ path: 'policies/self', subject: [roleRule('ops')], costObject: 'gamma' })],
        assignments: [],
      }),
      month,
    );

    expect(grants).toEqual([expect.objectContaining({ instance: 'policies/self', costObject: 'gamma' })]);
  });

  test('derives the monthly amount and how many slices a holder gets', () => {
    const grants = buildGrants(
      catalog({
        policies: [
          policy({ path: 'p/daily', cost: { day: 2 } }),
          policy({ path: 'p/unlimited', cost: { month: Number.MAX_SAFE_INTEGER } }),
          policy({ path: 'p/per-model', per: ['subject', 'object'], object: ['gpt', 'claude'] }),
          policy({ path: 'p/per-package', per: ['subject', 'object'] }),
        ],
        assignments: ['daily', 'unlimited', 'per-model', 'per-package'].map((id) =>
          assignment({ path: `alpha/${id}`, policy: `p/${id}` }),
        ),
      }),
      month,
    );

    expect(grants.map(({ monthAmount, slicesPerHolder }) => [monthAmount, slicesPerHolder])).toEqual([
      [60, 1],
      [null, 1],
      [100, 2],
      [100, null],
    ]);
  });
});

describe('countGroupMembers', () => {
  const [grant] = buildGrants(catalog(), month);

  test('counts people of the same cost object whose roles match', () => {
    const population = [
      { costObject: 'alpha', who: 'a', roles: ['dev'] },
      { costObject: 'alpha', who: 'b', roles: ['qa'] },
      { costObject: 'beta', who: 'c', roles: ['dev'] },
    ];

    expect(countGroupMembers(grant, population)).toBe(1);
  });

  test('matches roles by a regular expression and skips an invalid one', () => {
    const regexGrant = {
      ...grant,
      subject: [{ source: 'roles', function: SubjectRuleFunction.REGEX, targets: ['dev-.*', '('] }],
    };

    expect(countGroupMembers(regexGrant, [{ costObject: 'alpha', who: 'a', roles: ['dev-team'] }])).toBe(1);
    expect(countGroupMembers(regexGrant, [{ costObject: 'alpha', who: 'a', roles: ['qa'] }])).toBe(0);
  });

  test('cannot count a subject that matches on anything but roles', () => {
    const claimGrant = {
      ...grant,
      subject: [{ source: 'team', function: SubjectRuleFunction.EQUAL, targets: ['x'] }],
    };

    expect(countGroupMembers(claimGrant, [{ costObject: 'alpha', who: 'a', roles: [] }])).toBeNull();
  });
});

describe('buildGrantRow', () => {
  const grants = buildGrants(
    catalog({
      policies: [policy(), policy({ path: 'policies/shared', per: [] })],
      assignments: [
        assignment(),
        assignment({ path: 'alpha/people', subject: [personRule('a@x', 'b@x', 'c@x')] }),
        assignment({ path: 'alpha/pool', policy: 'policies/shared' }),
      ],
    }),
    month,
  );
  const [group, people, shared] = grants;

  test('allocates one limit per holder', () => {
    expect(getHolderLimit(group)).toBe(100);
    expect(buildGrantRow(shared, 9, 10, null, month)).toMatchObject({
      holders: 1,
      holderCount: HolderCount.Exact,
      allocated: 100,
    });
    expect(buildGrantRow(people, 1, 10, null, month)).toMatchObject({ holders: 3, allocated: 300 });
  });

  test('counts a group by its members or its active users, whichever is larger', () => {
    expect(buildGrantRow(group, 2, 10, 5, month)).toMatchObject({
      holders: 5,
      holderCount: HolderCount.Active,
      allocated: 500,
    });
    expect(buildGrantRow(group, 4, 10, null, month)).toMatchObject({ holders: 4, allocated: 400 });
  });

  test('leaves the allocation unknown when the holder limit is unknown', () => {
    const unlimited = { ...group, monthAmount: null };

    expect(buildGrantRow(unlimited, 1, 10, 1, month).allocated).toBeNull();
  });
});
