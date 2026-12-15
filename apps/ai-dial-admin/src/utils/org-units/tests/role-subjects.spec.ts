import { describe, expect, test } from 'vitest';

import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { OrgUnitRoleAssignment, OrgUnitSubject, OrgUnitSubjectFunction } from '@/src/models/dial/org-unit';
import {
  assignmentsToSubject,
  diffAssignments,
  isSubjectChanged,
  subjectToAssignments,
} from '@/src/utils/org-units/role-subjects';

const equal = (source: string, targets: string[]): OrgUnitSubject => ({
  type: 'claimsPredicate',
  source,
  function: OrgUnitSubjectFunction.EQUAL,
  targets,
});

const EVERYONE: OrgUnitSubject = { type: 'claimsPredicate', source: 'sub', function: OrgUnitSubjectFunction.TRUE };

const stored = (id: string, subject: OrgUnitSubject): OrgUnitRoleAssignment => ({ id, roleName: 'editor', subject });

const specified = (...tags: [string, string][]): SubjectDraft => ({
  mode: SubjectMode.Specified,
  tags: tags.map(([source, value]) => ({ source, value })),
});

describe('assignmentsToSubject', () => {
  test('reads no assignments as empty Specified', () => {
    expect(assignmentsToSubject([])).toEqual({ mode: SubjectMode.Specified, tags: [] });
  });

  test('flattens multi-target assignments into one tag per target', () => {
    expect(
      assignmentsToSubject([stored('1', equal('email', ['a@x.com'])), stored('2', equal('dept', ['risk', 'legal']))]),
    ).toEqual(specified(['email', 'a@x.com'], ['dept', 'risk'], ['dept', 'legal']));
  });

  test('reads Everyone as Everyone, also when other assignments are stored', () => {
    expect(assignmentsToSubject([stored('1', EVERYONE)])).toEqual({ mode: SubjectMode.Everyone, tags: [] });
    expect(assignmentsToSubject([stored('1', EVERYONE), stored('2', equal('email', ['a@x.com']))]).mode).toBe(
      SubjectMode.Everyone,
    );
  });

  test('keeps a subject the control cannot express read-only', () => {
    const raw: OrgUnitSubject = { type: 'claimsPredicate', source: 'tenant', function: OrgUnitSubjectFunction.TRUE };

    const subject = assignmentsToSubject([stored('1', raw)]);

    expect(subject.mode).toBe(SubjectMode.Foreign);
    expect(subject.rules).toEqual([{ source: 'tenant', function: 'TRUE', targets: undefined }]);
  });
});

describe('subjectToAssignments', () => {
  test('writes Nobody as nothing and Everyone as the single sub assignment', () => {
    expect(subjectToAssignments({ mode: SubjectMode.Nobody, tags: [] })).toEqual([]);
    expect(subjectToAssignments({ mode: SubjectMode.Everyone, tags: [] })).toEqual([EVERYONE]);
  });

  test('groups values of one source into one assignment, in the order sources were added', () => {
    expect(subjectToAssignments(specified(['email', 'a@x.com'], ['roles', 'admin'], ['email', 'b@x.com']))).toEqual([
      equal('email', ['a@x.com', 'b@x.com']),
      equal('roles', ['admin']),
    ]);
  });

  test('writes Specified with nothing added as no assignments', () => {
    expect(subjectToAssignments(specified())).toEqual([]);
  });
});

describe('isSubjectChanged', () => {
  const baseline = assignmentsToSubject([stored('1', equal('email', ['a@x.com']))]);

  test('is false for an equal subject and for Nobody versus empty Specified', () => {
    expect(isSubjectChanged(baseline, specified(['email', 'a@x.com']))).toBe(false);
    expect(isSubjectChanged({ mode: SubjectMode.Nobody, tags: [] }, specified())).toBe(false);
  });

  test('is true when a value, a source or the mode changes', () => {
    expect(isSubjectChanged(baseline, specified(['email', 'a@x.com'], ['email', 'b@x.com']))).toBe(true);
    expect(isSubjectChanged(baseline, specified())).toBe(true);
    expect(isSubjectChanged(baseline, { mode: SubjectMode.Everyone, tags: [] })).toBe(true);
  });

  test('is false for a stored Everyone-plus-others role that is left as shown', () => {
    const shown = assignmentsToSubject([stored('1', EVERYONE), stored('2', equal('email', ['a@x.com']))]);

    expect(isSubjectChanged(shown, { mode: SubjectMode.Everyone, tags: [] })).toBe(false);
  });

  test('is false for a read-only subject', () => {
    const foreign: SubjectDraft = { mode: SubjectMode.Foreign, tags: [], rules: [] };

    expect(isSubjectChanged(foreign, foreign)).toBe(false);
  });
});

describe('diffAssignments', () => {
  test('creates only what is new and deletes only what is no longer wanted', () => {
    const keep = stored('1', equal('roles', ['admin']));
    const drop = stored('2', equal('dept', ['risk']));

    const { toAdd, toRemove } = diffAssignments([keep, drop], [equal('roles', ['admin']), equal('email', ['a@x.com'])]);

    expect(toAdd).toEqual([equal('email', ['a@x.com'])]);
    expect(toRemove).toEqual([drop]);
  });

  test('replaces a source whose values changed: deletes the stored one, creates the new one', () => {
    const old = stored('1', equal('email', ['a@x.com']));

    const { toAdd, toRemove } = diffAssignments([old], [equal('email', ['a@x.com', 'b@x.com'])]);

    expect(toRemove).toEqual([old]);
    expect(toAdd).toEqual([equal('email', ['a@x.com', 'b@x.com'])]);
  });

  test('leaves unchanged a source whose targets are only in another order or case', () => {
    const { toAdd, toRemove } = diffAssignments(
      [stored('1', equal('email', ['B@x.com', 'a@x.com']))],
      [equal('email', ['a@x.com', 'b@x.com'])],
    );

    expect(toAdd).toEqual([]);
    expect(toRemove).toEqual([]);
  });

  test('deletes every other assignment when only Everyone is wanted', () => {
    const others = [stored('1', equal('email', ['a@x.com'])), stored('2', equal('roles', ['admin']))];

    const { toAdd, toRemove } = diffAssignments(others, [EVERYONE]);

    expect(toAdd).toEqual([EVERYONE]);
    expect(toRemove).toEqual(others);
  });
});
