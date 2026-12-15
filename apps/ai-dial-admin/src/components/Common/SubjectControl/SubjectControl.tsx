'use client';

import {
  ButtonAppearance,
  Input,
  PrimaryButton,
  RadioGroup,
  RadioGroupOrientation,
  Select,
} from '@epam/ai-dial-ui-kit';
import { FC, useCallback, useId, useMemo, useState } from 'react';
import classNames from 'classnames';

import { SubjectControlI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import AssignedToBlock from '@/src/components/Common/AssignedToBlock/AssignedToBlock';
import {
  addTags,
  getTagLabel,
  groupTagsByType,
  parseValues,
  removeTag,
  validateEntry,
} from '@/src/components/Common/SubjectControl/utils';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import {
  CLAIM_TYPES,
  ClaimType,
  EntryError,
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_ROLES,
  SubjectMode,
} from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft, SubjectTag } from '@/src/components/Common/SubjectControl/models';

const GROUP_LABELS: Record<ClaimType, SubjectControlI18nKey> = {
  [ClaimType.Email]: SubjectControlI18nKey.GroupEmails,
  [ClaimType.Role]: SubjectControlI18nKey.GroupRoles,
  [ClaimType.Custom]: SubjectControlI18nKey.GroupClaims,
};

const ENTRY_ERROR_MESSAGES: Record<EntryError, SubjectControlI18nKey> = {
  [EntryError.InvalidEmail]: SubjectControlI18nKey.InvalidEmail,
  [EntryError.InvalidValue]: SubjectControlI18nKey.InvalidValue,
  [EntryError.InvalidName]: SubjectControlI18nKey.InvalidName,
  [EntryError.ReservedName]: SubjectControlI18nKey.ReservedName,
};

const getTagKey = (tag: SubjectTag): string => `${tag.source}:${tag.value}`;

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
  /** Disables the control for a caller that has its own write rule, on top of the read-only administrator. */
  isReadonly?: boolean;
  modeLabels?: { everyone: string; specified: string };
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
  isReadonly = false,
  modeLabels,
  onChange,
}) => {
  const t = useI18n();
  const id = useId();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isDisabled = isReadOnlyAdmin || isReadonly;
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
  const { valuesError, nameError } = useMemo(
    () => validateEntry(claimType, claimName, values),
    [claimType, claimName, values],
  );
  const canAdd = !isDisabled && !!source && values.length > 0 && !valuesError && !nameError;

  const modeItems = useMemo(
    () => [
      ...(isNobodyShown ? [{ value: SubjectMode.Nobody, label: t(SubjectControlI18nKey.Nobody) }] : []),
      { value: SubjectMode.Everyone, label: modeLabels?.everyone ?? t(SubjectControlI18nKey.Everyone) },
      { value: SubjectMode.Specified, label: modeLabels?.specified ?? t(SubjectControlI18nKey.Specified) },
    ],
    [t, isNobodyShown, modeLabels],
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
    (key: string) => {
      const tag = subject.tags.find((item) => getTagKey(item) === key);
      if (tag) onChange({ ...subject, tags: removeTag(subject.tags, tag) });
    },
    [onChange, subject],
  );

  const onClearAll = useCallback(() => {
    onChange({ ...subject, tags: [] });
    document.getElementById(`${id}-values`)?.focus();
  }, [onChange, subject, id]);

  const assignedGroups = useMemo(
    () =>
      groupTagsByType(subject.tags).map((group) => ({
        key: group.type,
        label: t(GROUP_LABELS[group.type]),
        tags: group.tags.map((tag) => {
          const label = getTagLabel(tag);
          return { key: getTagKey(tag), label, removeLabel: t(SubjectControlI18nKey.RemoveClaim, { value: label }) };
        }),
      })),
    [subject.tags, t],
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
        id={`${id}-mode`}
        items={modeItems}
        value={subject.mode}
        disabled={isDisabled}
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
                id={`${id}-claim`}
                className="w-40 shrink-0"
                ariaLabel={t(SubjectControlI18nKey.ClaimType)}
                options={claimOptions}
                value={claimType}
                disabled={isDisabled}
                onChange={(type) => setClaimType(type as ClaimType)}
              />
              {isCustom && (
                <Input
                  id={`${id}-name`}
                  containerClassName="flex-1"
                  aria-label={t(SubjectControlI18nKey.ClaimName)}
                  placeholder={t(SubjectControlI18nKey.ClaimNamePlaceholder)}
                  value={claimName}
                  invalid={!!nameError}
                  error={nameError ? t(ENTRY_ERROR_MESSAGES[nameError]) : undefined}
                  disabled={isDisabled}
                  onChange={(value) => setClaimName(value ?? '')}
                />
              )}
              <Input
                id={`${id}-values`}
                containerClassName="flex-1"
                aria-label={t(SubjectControlI18nKey.ClaimValues)}
                placeholder={t(SubjectControlI18nKey.ClaimValuesPlaceholder)}
                value={valuesInput}
                invalid={!!valuesError}
                error={valuesError ? t(ENTRY_ERROR_MESSAGES[valuesError]) : undefined}
                disabled={isDisabled}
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
            <div className={classNames('pl-6', isFullWidth ? 'flex-1 min-w-0' : STANDARD_CONTROL_WIDTH)}>
              <AssignedToBlock
                title={t(SubjectControlI18nKey.AssignedTo)}
                clearLabel={t(SubjectControlI18nKey.ClearAll)}
                groups={assignedGroups}
                isReadonly={isDisabled}
                onRemove={onRemoveClaim}
                onClearAll={onClearAll}
              />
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
