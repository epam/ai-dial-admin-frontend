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

import { SubjectControlI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { addTags, getTagLabel, parseValues, removeTag } from '@/src/components/Common/SubjectControl/utils';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import {
  CLAIM_TYPES,
  ClaimType,
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_ROLES,
  SubjectMode,
} from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft, SubjectTag } from '@/src/components/Common/SubjectControl/models';

const CLAIM_LABELS: Record<ClaimType, SubjectControlI18nKey> = {
  [ClaimType.Email]: SubjectControlI18nKey.ClaimEmail,
  [ClaimType.Role]: SubjectControlI18nKey.ClaimRole,
  [ClaimType.Custom]: SubjectControlI18nKey.ClaimCustom,
};

interface Props {
  subject: SubjectDraft;
  /** Shows the "add at least one" error from the start, instead of after the first interaction. */
  isValidationShown?: boolean;
  /** Adds a Nobody choice first, for a setting where an empty rule list means nobody. */
  isNobodyShown?: boolean;
  /** Lets the claim inputs fill the row, for a container such as a modal that supplies its own width. */
  isFullWidth?: boolean;
  onChange: (subject: SubjectDraft) => void;
}

/**
 * Who a setting applies to, in Core's subject-rule format: nobody (opt-in), everyone signed in, or the users, roles
 * and claims added one list at a time. Rules it cannot express are shown read-only and kept untouched.
 */
const SubjectControl: FC<Props> = ({
  subject,
  isValidationShown = false,
  isNobodyShown = false,
  isFullWidth = false,
  onChange,
}) => {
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

  const modeItems = useMemo(
    () => [
      ...(isNobodyShown ? [{ value: SubjectMode.Nobody, label: t(SubjectControlI18nKey.Nobody) }] : []),
      { value: SubjectMode.Everyone, label: t(SubjectControlI18nKey.Everyone) },
      { value: SubjectMode.Specified, label: t(SubjectControlI18nKey.Specified) },
    ],
    [t, isNobodyShown],
  );

  const claimOptions = useMemo(() => CLAIM_TYPES.map((type) => ({ value: type, label: t(CLAIM_LABELS[type]) })), [t]);

  const onChangeMode = useCallback(
    (mode: string) => onChange({ ...subject, mode: mode as SubjectMode }),
    [onChange, subject],
  );

  const onAddClaim = useCallback(() => {
    onChange({ ...subject, mode: SubjectMode.Specified, tags: addTags(subject.tags, source, values) });
    setValuesInput('');
  }, [onChange, subject, source, values]);

  const onRemoveClaim = useCallback(
    (tag: SubjectTag) => onChange({ ...subject, tags: removeTag(subject.tags, tag) }),
    [onChange, subject],
  );

  if (subject.mode === SubjectMode.Foreign) {
    return (
      <div className="flex flex-col gap-y-2">
        <p className="dial-small-text text-secondary">{t(SubjectControlI18nKey.Foreign)}</p>
        <ul className="flex flex-col gap-y-1 dial-small-text">
          {subject.rules?.map((rule, index) => (
            // Stored rules have no id and are shown, never reordered.
            <li key={index}>{`${rule.source} ${rule.function} ${(rule.targets ?? []).join(', ')}`.trim()}</li>
          ))}
        </ul>
      </div>
    );
  }

  const isSpecified = subject.mode === SubjectMode.Specified;
  const isTagsMissing = isSpecified && subject.tags.length === 0;

  return (
    <div className="flex flex-col gap-y-3">
      <RadioGroup
        id="subject-mode"
        items={modeItems}
        value={subject.mode}
        disabled={isReadOnlyAdmin}
        orientation={RadioGroupOrientation.Column}
        aria-label={t(SubjectControlI18nKey.Label)}
        onChange={onChangeMode}
      />
      {isSpecified && (
        <>
          <div className="flex flex-row items-start gap-x-2">
            <div
              className={classNames(
                'flex flex-row items-start gap-x-2 pl-6',
                isFullWidth ? 'flex-1 min-w-0' : STANDARD_CONTROL_WIDTH,
              )}
            >
              <Select
                id="subject-claim"
                className="w-40 shrink-0"
                ariaLabel={t(SubjectControlI18nKey.ClaimType)}
                options={claimOptions}
                value={claimType}
                disabled={isReadOnlyAdmin}
                onChange={(type) => setClaimType(type as ClaimType)}
              />
              {isCustom && (
                <Input
                  id="subject-claim-name"
                  containerClassName="flex-1"
                  aria-label={t(SubjectControlI18nKey.ClaimName)}
                  placeholder={t(SubjectControlI18nKey.ClaimNamePlaceholder)}
                  value={claimName}
                  disabled={isReadOnlyAdmin}
                  onChange={(value) => setClaimName(value ?? '')}
                />
              )}
              <Input
                id="subject-claim-values"
                containerClassName="flex-1"
                aria-label={t(SubjectControlI18nKey.ClaimValues)}
                placeholder={t(SubjectControlI18nKey.ClaimValuesPlaceholder)}
                value={valuesInput}
                disabled={isReadOnlyAdmin}
                onChange={(value) => setValuesInput(value ?? '')}
              />
            </div>
            <PrimaryButton
              appearance={ButtonAppearance.Outlined}
              label={t(SubjectControlI18nKey.AddClaim)}
              disabled={!canAdd}
              onClick={onAddClaim}
            />
          </div>
          {subject.tags.length > 0 && (
            <div className="flex flex-col gap-y-2 pl-6">
              <span className="dial-small-text text-secondary">{t(SubjectControlI18nKey.AddedClaims)}</span>
              <div className="flex flex-row flex-wrap items-center gap-2">
                {subject.tags.map((tag) => {
                  const label = getTagLabel(tag);
                  return (
                    <Tag
                      key={`${tag.source}:${tag.value}`}
                      label={label}
                      closable={!isReadOnlyAdmin}
                      removeLabel={t(SubjectControlI18nKey.RemoveClaim, { value: label })}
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
              {t(SubjectControlI18nKey.Required)}
            </p>
          )}
        </>
      )}
    </div>
  );
};

export default SubjectControl;
