import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  addOrgUnitAssignment,
  getOrgUnitAssignments,
  getOrgUnitRoles,
  removeOrgUnitAssignment,
} from '@/src/app/[lang]/folders-storage/actions';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { NOBODY_SUBJECT } from '@/src/components/FoldersStorage/constants';
import { RoleSubjects, RolesCardStatus } from '@/src/components/FoldersStorage/models';
import { OrgUnitRole, OrgUnitRoleAssignment } from '@/src/models/dial/org-unit';
import { ServerActionResponse } from '@/src/models/server-action';
import { OrgUnitErrorKind, mapOrgUnitError } from '@/src/utils/org-units/errors';
import {
  assignmentsToSubject,
  diffAssignments,
  isSubjectChanged,
  subjectToAssignments,
} from '@/src/utils/org-units/role-subjects';

const toRoleSubjects = (assignments: OrgUnitRoleAssignment[]): RoleSubjects => {
  const byRole = new Map<string, OrgUnitRoleAssignment[]>();
  assignments.forEach((assignment) => {
    byRole.set(assignment.roleName, [...(byRole.get(assignment.roleName) ?? []), assignment]);
  });
  return Object.fromEntries([...byRole].map(([roleName, items]) => [roleName, assignmentsToSubject(items)]));
};

export interface SaveRolesResult {
  isSuccess: boolean;
  errorMessage?: string;
}

/**
 * Local draft of a unit's role assignments, one subject (mode and values) per role. Changing `unitPath` reloads from
 * core, which drops any unsaved edits, the same as the rules editor when another folder is selected. When `isEnabled`
 * is false the caller lacks `read` on role assignments here, so core is not asked and the card reports forbidden.
 */
export const useUnitRolesDraft = (unitPath: string, isEnabled = true) => {
  const [status, setStatus] = useState(RolesCardStatus.LOADING);
  const [roles, setRoles] = useState<OrgUnitRole[]>([]);
  const [stored, setStored] = useState<OrgUnitRoleAssignment[]>([]);
  const [baseline, setBaseline] = useState<RoleSubjects>({});
  const [subjects, setSubjects] = useState<RoleSubjects>({});
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(async () => {
    const [rolesRes, assignmentsRes] = await Promise.all([getOrgUnitRoles(unitPath), getOrgUnitAssignments(unitPath)]);
    const failures = [rolesRes, assignmentsRes].filter((res) => !res.success);
    if (failures.length > 0) {
      const isForbidden = failures.some((res) => mapOrgUnitError(res).kind === OrgUnitErrorKind.FORBIDDEN);
      setStatus(isForbidden ? RolesCardStatus.FORBIDDEN : RolesCardStatus.ERROR);
      return;
    }
    const assignments = assignmentsRes.response?.items ?? [];
    const loaded = toRoleSubjects(assignments);
    setRoles(rolesRes.response?.items ?? []);
    setStored(assignments);
    setBaseline(loaded);
    setSubjects(loaded);
    setStatus(RolesCardStatus.READY);
  }, [unitPath]);

  useEffect(() => {
    if (!isEnabled) {
      setStatus(RolesCardStatus.FORBIDDEN);
      return;
    }
    setStatus(RolesCardStatus.LOADING);
    void load();
  }, [load, isEnabled]);

  const changeSubject = useCallback((roleName: string, subject: SubjectDraft) => {
    setSubjects((prev) => ({ ...prev, [roleName]: subject }));
  }, []);

  const discard = useCallback(() => setSubjects(baseline), [baseline]);

  const changedRoleNames = useMemo(
    () =>
      Object.keys(subjects).filter((roleName) =>
        isSubjectChanged(baseline[roleName] ?? NOBODY_SUBJECT, subjects[roleName]),
      ),
    [baseline, subjects],
  );

  const isChanged = changedRoleNames.length > 0;

  /** Sends only the difference, one call at a time, and stops at the first failure; core's state is reloaded either way. */
  const save = useCallback(async (): Promise<SaveRolesResult> => {
    setIsSaving(true);
    try {
      const diffs = changedRoleNames.map((roleName) => ({
        roleName,
        ...diffAssignments(
          stored.filter((assignment) => assignment.roleName === roleName),
          subjectToAssignments(subjects[roleName]),
        ),
      }));
      let failure: ServerActionResponse | undefined;
      const toAdd = diffs.flatMap(({ roleName, toAdd: added }) => added.map((subject) => ({ roleName, subject })));
      for (const { roleName, subject } of toAdd) {
        const res = await addOrgUnitAssignment(unitPath, { roleName, subject });
        if (!res.success) {
          failure = res;
          break;
        }
      }
      if (!failure) {
        for (const assignment of diffs.flatMap(({ toRemove }) => toRemove)) {
          const res = await removeOrgUnitAssignment(unitPath, assignment.id);
          if (!res.success) {
            failure = res;
            break;
          }
        }
      }
      await load();
      return failure ? { isSuccess: false, errorMessage: failure.errorMessage } : { isSuccess: true };
    } catch {
      return { isSuccess: false };
    } finally {
      setIsSaving(false);
    }
  }, [changedRoleNames, stored, subjects, load, unitPath]);

  return { status, roles, subjects, isChanged, isSaving, changeSubject, discard, save };
};
