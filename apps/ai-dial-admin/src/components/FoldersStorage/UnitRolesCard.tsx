'use client';

import { FC, useMemo } from 'react';
import { Badge, BadgeColor, BadgeVariant } from '@epam/ai-dial-ui-kit';

import SubjectControl from '@/src/components/Common/SubjectControl/SubjectControl';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { NOBODY_SUBJECT } from '@/src/components/FoldersStorage/constants';
import { RoleSubjects } from '@/src/components/FoldersStorage/models';
import { OrgUnitRole } from '@/src/models/dial/org-unit';
import { FoldersI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  roles: OrgUnitRole[];
  subjects: RoleSubjects;
  isReadonly?: boolean;
  onChange: (roleName: string, subject: SubjectDraft) => void;
}

const UnitRolesCard: FC<Props> = ({ roles, subjects, isReadonly, onChange }) => {
  const t = useI18n();
  const sections = useMemo(() => {
    const known = new Set(roles.map((role) => role.name));
    const orphanRoles = Object.keys(subjects).filter((name) => !known.has(name));
    return [...roles, ...orphanRoles.map((name) => ({ name }) as OrgUnitRole)];
  }, [roles, subjects]);

  return (
    <div className="flex flex-col gap-4 min-w-0 overflow-auto min-h-0 flex-1">
      {sections.map((role) => {
        const subject = subjects[role.name] ?? NOBODY_SUBJECT;
        const isEveryone = subject.mode === SubjectMode.Everyone;
        const hasAssignments = subject.mode === SubjectMode.Specified && subject.tags.length > 0;
        const label = isEveryone
          ? t(FoldersI18nKey.RoleEveryone)
          : hasAssignments
            ? t(FoldersI18nKey.RoleAssigned, { count: subject.tags.length })
            : t(FoldersI18nKey.RoleNoOne);
        return (
          <section key={role.name} role="group" aria-label={role.name} className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="truncate capitalize">{role.name}</h3>
                {subject.mode !== SubjectMode.Foreign && (
                  <Badge
                    label={label}
                    variant={BadgeVariant.Filled}
                    color={isEveryone ? BadgeColor.Green : hasAssignments ? BadgeColor.Blue : BadgeColor.Red}
                  />
                )}
              </div>
              {role.description && <span className="dial-tiny-text text-secondary">{role.description}</span>}
            </div>
            <SubjectControl
              subject={subject}
              modeLabels={{ everyone: t(FoldersI18nKey.GrantEveryone), specified: t(FoldersI18nKey.GrantSpecified) }}
              isReadonly={isReadonly}
              onChange={(nextSubject) => onChange(role.name, nextSubject)}
            />
          </section>
        );
      })}
    </div>
  );
};

export default UnitRolesCard;
