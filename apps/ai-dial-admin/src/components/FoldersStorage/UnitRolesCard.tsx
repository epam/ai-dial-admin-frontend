'use client';

import { FC, useMemo } from 'react';

import SubjectControl from '@/src/components/Common/SubjectControl/SubjectControl';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { NOBODY_SUBJECT } from '@/src/components/FoldersStorage/constants';
import { RoleSubjects } from '@/src/components/FoldersStorage/models';
import { OrgUnitRole } from '@/src/models/dial/org-unit';

interface Props {
  roles: OrgUnitRole[];
  subjects: RoleSubjects;
  isReadonly?: boolean;
  onChange: (roleName: string, subject: SubjectDraft) => void;
}

const UnitRolesCard: FC<Props> = ({ roles, subjects, isReadonly, onChange }) => {
  const sections = useMemo(() => {
    const known = new Set(roles.map((role) => role.name));
    const orphanRoles = Object.keys(subjects).filter((name) => !known.has(name));
    return [...roles, ...orphanRoles.map((name) => ({ name }) as OrgUnitRole)];
  }, [roles, subjects]);

  return (
    <div className="flex flex-col gap-4 min-w-0 overflow-auto">
      {sections.map((role) => (
        <section
          key={role.name}
          role="group"
          aria-label={role.name}
          className="flex flex-col gap-3 bg-layer-raised py-4 px-6 rounded-lg min-w-0"
        >
          <div className="flex flex-col gap-1 min-w-0">
            <h3 className="truncate">{role.name}</h3>
            {role.description && <span className="dial-tiny-text text-secondary">{role.description}</span>}
          </div>
          <SubjectControl
            subject={subjects[role.name] ?? NOBODY_SUBJECT}
            isNobodyShown
            isReadonly={isReadonly}
            onChange={(subject) => onChange(role.name, subject)}
          />
        </section>
      ))}
    </div>
  );
};

export default UnitRolesCard;
