import { describe, expect, test } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import {
  fromPair,
  getPairPath,
  hasAssignmentChanged,
  hasPolicyChanged,
  toAssignmentPayload,
  toPolicyPayload,
} from '@/src/utils/policies/pair';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectRuleFunction } from '@/src/models/dial/subject';

const ENTITY: PolicyAssignmentEntity = {
  name: 'grant-1',
  costObject: 'team-a',
  quantity: PolicyQuantity.COST,
  kind: PolicyKind.BUDGET,
  limits: [
    { window: LimitWindow.Month, amount: 200 },
    { window: LimitWindow.Day, amount: 10 },
  ],
  subject: { mode: SubjectMode.Everyone, tags: [] },
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

describe('getPairPath', () => {
  test('is the cost object folder and the shared name', () => {
    expect(getPairPath('grant-1', 'team-a')).toBe('team-a/grant-1');
  });
});

describe('toPolicyPayload', () => {
  test('carries the budget fields and the given priority', () => {
    expect(toPolicyPayload(ENTITY, 30)).toEqual({
      kind: 'budget',
      quantity: 'cost',
      priority: 30,
      object: '*',
      per: ['subject'],
      cost: { month: 200, day: 10 },
    });
  });

  test.each([
    [{ isPerSubject: false, isPerObject: false }, []],
    [{ isPerSubject: false, isPerObject: true }, ['object']],
    [{ isPerSubject: true, isPerObject: true }, ['subject', 'object']],
  ])('writes the sharing %j as per %j', (sharing, per) => {
    expect(toPolicyPayload({ ...ENTITY, sharing }, 10).per).toEqual(per);
  });

  test('writes an unsupported stored per back as stored', () => {
    const sharing = { isPerSubject: true, isPerObject: false, rawPer: ['subject', 'key'] };
    expect(toPolicyPayload({ ...ENTITY, sharing }, 10).per).toEqual(['subject', 'key']);
  });

  test('never pins a subject or a cost object, so Core does not treat the policy as self-applying', () => {
    const payload = toPolicyPayload(ENTITY, 10);
    expect(payload).not.toHaveProperty('subject');
    expect(payload).not.toHaveProperty('costObject');
  });

  test('lists the selected deployments', () => {
    const entity = { ...ENTITY, deployments: { mode: DeploymentsMode.Specific, names: ['m1'] } };
    expect(toPolicyPayload(entity, 10).object).toEqual(['m1']);
  });

  test('references a package as one "@name" string', () => {
    const entity = { ...ENTITY, deployments: { mode: DeploymentsMode.Package, names: [], packageName: 'eng' } };
    expect(toPolicyPayload(entity, 10).object).toBe('@eng');
  });

  test('writes an unsupported stored object back as stored', () => {
    const rawObject = ['@eng', 'm1'];
    const entity = { ...ENTITY, deployments: { mode: DeploymentsMode.Unsupported, names: [], rawObject } };
    expect(toPolicyPayload(entity, 10).object).toEqual(rawObject);
  });
});

describe('toAssignmentPayload', () => {
  test('references the policy of the same name and pins the subject and the cost object', () => {
    expect(toAssignmentPayload(ENTITY)).toEqual({
      policy: 'team-a/grant-1',
      costObject: 'team-a',
      subject: [{ source: 'sub', function: SubjectRuleFunction.TRUE }],
    });
  });

  test('omits blank free-text fields and keeps filled ones', () => {
    const payload = toAssignmentPayload({
      ...ENTITY,
      source: '  ',
      ticket: 'T-1',
      description: '',
      expiresAt: '2027-01-01T00:00:00Z',
    });

    expect(payload.source).toBeUndefined();
    expect(payload.description).toBeUndefined();
    expect(payload.ticket).toBe('T-1');
    expect(payload.expiresAt).toBe('2027-01-01T00:00:00Z');
  });

  test('carries no budget field, which Core refuses on an assignment', () => {
    const payload = toAssignmentPayload(ENTITY);
    ['kind', 'quantity', 'cost', 'object', 'per', 'priority'].forEach((field) =>
      expect(payload).not.toHaveProperty(field),
    );
  });
});

describe('fromPair — package object', () => {
  test('reads a stored "@name" as a package and keeps a mixed list untouched', () => {
    const assignment = { policy: 'team-a/grant-1' };
    const read = (object: string | string[]) =>
      fromPair({ name: 'grant-1', costObject: 'team-a', policy: { object }, assignment }).deployments;

    expect(read('@eng')).toEqual({ mode: DeploymentsMode.Package, names: [], packageName: 'eng' });
    expect(read(['@eng', 'm1'])).toEqual({
      mode: DeploymentsMode.Unsupported,
      names: [],
      rawObject: ['@eng', 'm1'],
    });
  });
});

describe('fromPair — sharing', () => {
  const assignment = { policy: 'team-a/grant-1' };
  const read = (per?: string[]) =>
    fromPair({ name: 'grant-1', costObject: 'team-a', policy: { per }, assignment }).sharing;

  test('reads a stored pool and per-object shape into the checkboxes', () => {
    expect(read([])).toEqual({ isPerSubject: false, isPerObject: false });
    expect(read(['object'])).toEqual({ isPerSubject: false, isPerObject: true });
  });

  test('reads a missing per as per person', () => {
    expect(read(undefined)).toEqual({ isPerSubject: true, isPerObject: false });
  });

  test('keeps an unsupported per untouched', () => {
    expect(read(['subject', 'key']).rawPer).toEqual(['subject', 'key']);
  });
});

describe('fromPair', () => {
  const policy = toPolicyPayload(ENTITY, 10);
  const assignment = toAssignmentPayload({ ...ENTITY, source: 'jira', ticket: 'T-1' });

  test('rebuilds the entity from the two records', () => {
    expect(fromPair({ name: 'grant-1', costObject: 'team-a', policy, assignment })).toEqual({
      ...ENTITY,
      priority: 10,
      source: 'jira',
      ticket: 'T-1',
      description: undefined,
      expiresAt: undefined,
      isPolicyShared: false,
    });
  });

  test('marks the policy shared when the assignment points at another policy', () => {
    const other = { ...assignment, policy: 'team-a/other' };
    expect(fromPair({ name: 'grant-1', costObject: 'team-a', policy, assignment: other }).isPolicyShared).toBe(true);
  });

  test('marks the policy shared when it is missing and falls back to budget defaults', () => {
    const entity = fromPair({ name: 'grant-1', costObject: 'team-a', policy: null, assignment });
    expect(entity.isPolicyShared).toBe(true);
    expect(entity.quantity).toBe(PolicyQuantity.COST);
    expect(entity.kind).toBe(PolicyKind.BUDGET);
    expect(entity.limits).toEqual([{ window: LimitWindow.Month }]);
  });
});

describe('hasPolicyChanged and hasAssignmentChanged', () => {
  test('a limit or deployment edit changes the policy only', () => {
    const edited = { ...ENTITY, limits: [{ window: LimitWindow.Month, amount: 5 }] };
    expect(hasPolicyChanged(ENTITY, edited)).toBe(true);
    expect(hasAssignmentChanged(ENTITY, edited)).toBe(false);
  });

  test('a subject or free-text edit changes the assignment only', () => {
    const edited = { ...ENTITY, ticket: 'T-2' };
    expect(hasAssignmentChanged(ENTITY, edited)).toBe(true);
    expect(hasPolicyChanged(ENTITY, edited)).toBe(false);
  });

  test('a sharing-only edit changes the policy only', () => {
    const edited = { ...ENTITY, sharing: { isPerSubject: false, isPerObject: false } };
    expect(hasPolicyChanged(ENTITY, edited)).toBe(true);
    expect(hasAssignmentChanged(ENTITY, edited)).toBe(false);
  });

  test('reordering limit rows is no change', () => {
    const reordered = { ...ENTITY, limits: [...ENTITY.limits].reverse() };
    expect(hasPolicyChanged(ENTITY, reordered)).toBe(false);
  });
});

describe('caps', () => {
  const CAP: PolicyAssignmentEntity = { ...ENTITY, name: 'opus-cap', kind: PolicyKind.CAP, attachedTo: 'grant-1' };

  test('writes a cap policy without a priority, even when one is given', () => {
    const payload = toPolicyPayload(CAP, 30);
    expect(payload).toEqual({
      kind: 'cap',
      quantity: 'cost',
      object: '*',
      per: ['subject'],
      cost: { month: 200, day: 10 },
    });
    expect(payload).not.toHaveProperty('priority');
  });

  test('keeps the priority of a budget and of a policy whose kind is not set', () => {
    expect(toPolicyPayload(ENTITY, 30).priority).toBe(30);
    expect(toPolicyPayload({ ...ENTITY, kind: undefined }, 30)).toMatchObject({ kind: 'budget', priority: 30 });
  });

  test('writes the host of an attached cap as an id inside the cap cost object', () => {
    expect(toAssignmentPayload(CAP).attachedTo).toBe('team-a/grant-1');
  });

  test('writes no attachedTo for a standalone cap or a blank one', () => {
    expect(toAssignmentPayload({ ...CAP, attachedTo: undefined }).attachedTo).toBeUndefined();
    expect(toAssignmentPayload({ ...CAP, attachedTo: ' ' }).attachedTo).toBeUndefined();
  });

  test('never writes attachedTo for a budget, which Core refuses', () => {
    expect(toAssignmentPayload({ ...ENTITY, attachedTo: 'grant-1' }).attachedTo).toBeUndefined();
  });

  test('reads the host name back from the stored id', () => {
    const assignment = toAssignmentPayload(CAP);
    const policy = toPolicyPayload(CAP);
    expect(fromPair({ name: 'opus-cap', costObject: 'team-a', policy, assignment }).attachedTo).toBe('grant-1');
    expect(fromPair({ name: 'opus-cap', costObject: 'team-a', policy, assignment }).kind).toBe(PolicyKind.CAP);
  });

  test('keeps an id outside the cap cost object as stored', () => {
    const assignment = { policy: 'team-a/opus-cap', attachedTo: 'team-b/grant-1' };
    expect(fromPair({ name: 'opus-cap', costObject: 'team-a', policy: null, assignment }).attachedTo).toBe(
      'team-b/grant-1',
    );
  });

  test('round-trips the attachment through a save of an unrelated edit', () => {
    const loaded = fromPair({
      name: 'opus-cap',
      costObject: 'team-a',
      policy: toPolicyPayload(CAP),
      assignment: toAssignmentPayload(CAP),
    });
    const edited = { ...loaded, ticket: 'T-9' };

    expect(hasAssignmentChanged(loaded, edited)).toBe(true);
    expect(toAssignmentPayload(edited).attachedTo).toBe('team-a/grant-1');
    expect(hasAssignmentChanged(loaded, { ...loaded })).toBe(false);
    expect(hasPolicyChanged(loaded, edited)).toBe(false);
  });
});

describe('fromPair — priority', () => {
  const assignment = { policy: 'team-a/grant-1' };

  test('carries the stored priority of the policy', () => {
    expect(fromPair({ name: 'grant-1', costObject: 'team-a', policy: { priority: 30 }, assignment }).priority).toBe(30);
  });

  test('leaves it unset when the policy was not read', () => {
    expect(fromPair({ name: 'grant-1', costObject: 'team-a', policy: null, assignment }).priority).toBeUndefined();
  });
});
