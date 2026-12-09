import { describe, expect, test } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { PolicyJsonError } from '@/src/models/dial/policy-json';
import { SubjectRuleFunction } from '@/src/models/dial/subject';
import { fromAssignmentText, toAssignmentRecord } from '@/src/utils/policies/pair-json';

const ENTITY: PolicyAssignmentEntity = {
  name: 'grant-1',
  costObject: 'team-a',
  quantity: PolicyQuantity.COST,
  kind: PolicyKind.BUDGET,
  priority: 30,
  limits: [{ window: LimitWindow.Month, amount: 200 }],
  subject: { mode: SubjectMode.Specified, tags: [{ source: 'roles', value: 'admin' }] },
  deployments: { mode: DeploymentsMode.Specific, names: ['m1'] },
  sharing: { isPerSubject: true, isPerObject: false },
  ticket: 'T-1',
};

const edit = (change: (record: Record<string, any>) => void, current = ENTITY) => {
  const record = JSON.parse(JSON.stringify(toAssignmentRecord(current)));
  change(record);
  return fromAssignmentText(JSON.stringify(record), current);
};

describe('toAssignmentRecord', () => {
  test('shows the assignment as Core stores it, with the derived policy path', () => {
    expect(toAssignmentRecord(ENTITY)).toEqual({
      policy: 'team-a/grant-1',
      costObject: 'team-a',
      subject: [{ source: 'roles', function: SubjectRuleFunction.EQUAL, targets: ['admin'] }],
      ticket: 'T-1',
    });
  });
});

describe('fromAssignmentText — attached cap', () => {
  const CAP: PolicyAssignmentEntity = { ...ENTITY, name: 'opus-cap', kind: PolicyKind.CAP, attachedTo: 'grant-1' };

  test('shows the host as an id inside the cap cost object', () => {
    expect(toAssignmentRecord(CAP).attachedTo).toBe('team-a/grant-1');
  });

  test('reads an edited host back as a name', () => {
    expect(edit((record) => (record.attachedTo = 'team-a/other'), CAP).value?.attachedTo).toBe('other');
  });

  test('reads a removed host as none', () => {
    expect(edit((record) => delete record.attachedTo, CAP).value?.attachedTo).toBeUndefined();
  });

  test('reports a host that is not text', () => {
    expect(edit((record) => (record.attachedTo = 1), CAP).errors).toEqual([PolicyJsonError.InvalidAssignment]);
  });
});

describe('fromAssignmentText', () => {
  test('reads back an untouched record as the same entity', () => {
    expect(edit(() => undefined)).toEqual({ value: ENTITY, errors: [] });
  });

  test('reads an edit of the free-text fields, the cost object and the subject', () => {
    const { value } = edit((record) => {
      record.description = 'for the team';
      record.expiresAt = '2027-01-01T00:00:00Z';
      record.costObject = 'team-b';
      record.subject = [];
    });

    expect(value).toEqual({
      ...ENTITY,
      description: 'for the team',
      expiresAt: '2027-01-01T00:00:00Z',
      costObject: 'team-b',
      subject: { mode: SubjectMode.Everyone, tags: [] },
    });
  });

  test('drops a field removed from the record', () => {
    expect(edit((record) => delete record.ticket).value?.ticket).toBeUndefined();
  });

  test('ignores an edit of the policy path and leaves every policy field as it was', () => {
    const { value } = edit((record) => (record.policy = 'team-a/other'));

    expect(value).toEqual(ENTITY);
  });

  test.each([
    [
      'a numeric cost object',
      (record: Record<string, any>) => (record.costObject = 1),
      PolicyJsonError.InvalidAssignment,
    ],
    [
      'a missing cost object',
      (record: Record<string, any>) => delete record.costObject,
      PolicyJsonError.InvalidAssignment,
    ],
    ['a numeric ticket', (record: Record<string, any>) => (record.ticket = 1), PolicyJsonError.InvalidAssignment],
    [
      'a numeric description',
      (record: Record<string, any>) => (record.description = 1),
      PolicyJsonError.InvalidAssignment,
    ],
    ['a numeric source', (record: Record<string, any>) => (record.source = 1), PolicyJsonError.InvalidAssignment],
    ['a numeric expiresAt', (record: Record<string, any>) => (record.expiresAt = 1), PolicyJsonError.InvalidAssignment],
    [
      'a subject that is not a list',
      (record: Record<string, any>) => (record.subject = 'all'),
      PolicyJsonError.InvalidSubject,
    ],
    [
      'a subject of non-objects',
      (record: Record<string, any>) => (record.subject = [1]),
      PolicyJsonError.InvalidSubject,
    ],
  ])('reports %s', (_, change, error) => {
    expect(edit(change).errors).toEqual([error]);
  });

  test('reports text that is not JSON and JSON that is not an object', () => {
    expect(fromAssignmentText('{', ENTITY).errors).toEqual([PolicyJsonError.NotJson]);
    expect(fromAssignmentText('[]', ENTITY).errors).toEqual([PolicyJsonError.NotObject]);
  });
});
