'use client';

import { FC, useCallback, useEffect, useState } from 'react';

import { isEqual } from 'lodash';

import SubjectControl from '@/src/components/Common/SubjectControl/SubjectControl';
import { SystemPropertiesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { rulesToSubject, subjectToRules } from '@/src/components/Common/SubjectControl/utils';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { SubjectRule } from '@/src/models/dial/subject';

interface Props {
  rules?: SubjectRule[];
  onChangeSecuredSubject: (rules: SubjectRule[]) => void;
}

const SecuredSubjects: FC<Props> = ({ rules, onChangeSecuredSubject }) => {
  const t = useI18n();
  // Kept as state because an empty Specified draft and Nobody both store `[]`: deriving the draft from the
  // rules alone would flip back to Nobody before the first tag is added.
  const [draft, setDraft] = useState<SubjectDraft>(() => rulesToSubject(rules, SubjectMode.Nobody));

  // Follows the stored rules when they change from outside, such as Discard or a refresh after Save.
  useEffect(() => {
    setDraft((prev) => (isEqual(subjectToRules(prev), rules ?? []) ? prev : rulesToSubject(rules, SubjectMode.Nobody)));
  }, [rules]);

  const onChangeSubject = useCallback(
    (next: SubjectDraft) => {
      setDraft(next);
      const nextRules = subjectToRules(next);
      // An absent setting already means nobody, so choosing Specified before adding a tag is not an edit.
      if (!isEqual(nextRules, rules ?? [])) {
        onChangeSecuredSubject(nextRules);
      }
    },
    [onChangeSecuredSubject, rules],
  );

  return (
    <div className="h-full flex flex-col pt-3">
      <div className="flex items-center mb-4 h-10">
        <h1>{t(SystemPropertiesI18nKey.SecuredSubjectTitle)}</h1>
      </div>
      <p className="dial-small-text text-secondary mb-4 max-w-[560px]">
        {t(SystemPropertiesI18nKey.SecuredSubjectDescription)}
      </p>
      <SubjectControl subject={draft} isNobodyShown onChange={onChangeSubject} />
    </div>
  );
};

export default SecuredSubjects;
