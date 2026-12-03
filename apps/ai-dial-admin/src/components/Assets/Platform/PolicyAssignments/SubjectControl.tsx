'use client';

import {
  ButtonAppearance,
  Input,
  PrimaryButton,
  RadioGroup,
  RadioGroupOrientation,
  Select,
  Tag,
} from '@epam/ai-dial-ui-kit';
import { FC, useCallback, useMemo, useState } from 'react';
import classNames from 'classnames';

import {
  CLAIM_TYPES,
  ClaimType,
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_ROLES,
  SubjectKind,
} from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SubjectDraft, SubjectTag } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { addTags, getTagLabel, parseValues, removeTag } from '@/src/utils/policies/subject-draft';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';

const CLAIM_LABELS: Record<ClaimType, PolicyAssignmentsI18nKey> = {
  [ClaimType.Email]: PolicyAssignmentsI18nKey.ClaimEmail,
  [ClaimType.Role]: PolicyAssignmentsI18nKey.ClaimRole,
  [ClaimType.Custom]: PolicyAssignmentsI18nKey.ClaimCustom,
};

interface Props {
  subject: SubjectDraft;
  /** Shows the "add at least one" error from the start, instead of after the first interaction. */
  isValidationShown?: boolean;
  onChange: (subject: SubjectDraft) => void;
}

/** Who a budget applies to: everyone signed in, or the users, roles and claims added one list at a time. */
const SubjectControl: FC<Props> = ({ subject, isValidationShown = false, onChange }) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const [claimType, setClaimType] = useState<ClaimType>(ClaimType.Email);
  const [claimName, setClaimName] = useState('');
  const [valuesInput, setValuesInput] = useState('');

  const isCustom = claimType === ClaimType.Custom;
  const source = useMemo(() => {
    if (claimType === ClaimType.Email) return SUBJECT_SOURCE_EMAIL;
    if (claimType === ClaimType.Role) return SUBJECT_SOURCE_ROLES;
    return claimName.trim();
  }, [claimType, claimName]);
  const values = useMemo(() => parseValues(valuesInput), [valuesInput]);
  const canAdd = !isReadOnlyAdmin && !!source && values.length > 0;

  const kindItems = useMemo(
    () => [
      { value: SubjectKind.Everyone, label: t(PolicyAssignmentsI18nKey.SubjectEveryone) },
      { value: SubjectKind.Specified, label: t(PolicyAssignmentsI18nKey.SubjectSpecified) },
    ],
    [t],
  );

  const claimOptions = useMemo(() => CLAIM_TYPES.map((type) => ({ value: type, label: t(CLAIM_LABELS[type]) })), [t]);

  const onChangeKind = useCallback(
    (kind: string) => onChange({ ...subject, kind: kind as SubjectKind }),
    [onChange, subject],
  );

  const onAddClaim = useCallback(() => {
    onChange({ ...subject, kind: SubjectKind.Specified, tags: addTags(subject.tags, source, values) });
    setValuesInput('');
  }, [onChange, subject, source, values]);

  const onRemoveClaim = useCallback(
    (tag: SubjectTag) => onChange({ ...subject, tags: removeTag(subject.tags, tag) }),
    [onChange, subject],
  );

  if (subject.kind === SubjectKind.Foreign) {
    return (
      <div className="flex flex-col gap-y-2">
        <p className="dial-small-text text-secondary">{t(PolicyAssignmentsI18nKey.SubjectForeign)}</p>
        <ul className="flex flex-col gap-y-1 dial-small-text">
          {subject.rules?.map((rule, index) => (
            // Stored rules have no id and are shown, never reordered.
            <li key={index}>{`${rule.source} ${rule.function} ${(rule.targets ?? []).join(', ')}`.trim()}</li>
          ))}
        </ul>
      </div>
    );
  }

  const isSpecified = subject.kind === SubjectKind.Specified;
  const isTagsMissing = isSpecified && subject.tags.length === 0;

  return (
    <div className="flex flex-col gap-y-3">
      <RadioGroup
        id="subject-kind"
        items={kindItems}
        value={subject.kind}
        disabled={isReadOnlyAdmin}
        orientation={RadioGroupOrientation.Column}
        aria-label={t(PolicyAssignmentsI18nKey.Subject)}
        onChange={onChangeKind}
      />
      {isSpecified && (
        <>
          <div className="flex flex-row items-start gap-x-2">
            <div className={classNames('flex flex-row items-start gap-x-2 pl-6', STANDARD_CONTROL_WIDTH)}>
              <Select
                id="subject-claim"
                className="w-40 shrink-0"
                ariaLabel={t(PolicyAssignmentsI18nKey.ClaimType)}
                options={claimOptions}
                value={claimType}
                disabled={isReadOnlyAdmin}
                onChange={(type) => setClaimType(type as ClaimType)}
              />
              {isCustom && (
                <Input
                  id="subject-claim-name"
                  containerClassName="flex-1"
                  aria-label={t(PolicyAssignmentsI18nKey.ClaimName)}
                  placeholder={t(PolicyAssignmentsI18nKey.ClaimNamePlaceholder)}
                  value={claimName}
                  disabled={isReadOnlyAdmin}
                  onChange={(value) => setClaimName(value ?? '')}
                />
              )}
              <Input
                id="subject-claim-values"
                containerClassName="flex-1"
                aria-label={t(PolicyAssignmentsI18nKey.ClaimValues)}
                placeholder={t(PolicyAssignmentsI18nKey.ClaimValuesPlaceholder)}
                value={valuesInput}
                disabled={isReadOnlyAdmin}
                onChange={(value) => setValuesInput(value ?? '')}
              />
            </div>
            <PrimaryButton
              appearance={ButtonAppearance.Outlined}
              label={t(PolicyAssignmentsI18nKey.AddClaim)}
              disabled={!canAdd}
              onClick={onAddClaim}
            />
          </div>
          {subject.tags.length > 0 && (
            <div className="flex flex-col gap-y-2 pl-6">
              <span className="dial-small-text text-secondary">{t(PolicyAssignmentsI18nKey.AddedClaims)}</span>
              <div className="flex flex-row flex-wrap items-center gap-2">
                {subject.tags.map((tag) => {
                  const label = getTagLabel(tag);
                  return (
                    <Tag
                      key={`${tag.source}:${tag.value}`}
                      label={label}
                      closable={!isReadOnlyAdmin}
                      removeLabel={t(PolicyAssignmentsI18nKey.RemoveClaim, { value: label })}
                      onRemove={() => onRemoveClaim(tag)}
                      className="h-6 rounded-md border border-secondary bg-layer-sunken"
                    />
                  );
                })}
              </div>
            </div>
          )}
          {isTagsMissing && isValidationShown && (
            <p role="alert" className="dial-tiny-text text-error pl-6">
              {t(PolicyAssignmentsI18nKey.SubjectRequired)}
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default SubjectControl;
