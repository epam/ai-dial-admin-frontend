'use client';

import { FC, useId } from 'react';

import { Checkbox, Label, Notification, NotificationType, NotificationVariant, RadioGroup } from '@epam/ai-dial-ui-kit';

import { EntryDraft, EntryLocks, SchemaAccess } from '@/src/components/Analytics/Tables/access/models';
import { isReadLocked, isSchemaAccessLocked, isWriteLocked } from '@/src/components/Analytics/Tables/access/utils';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { IneffectiveGrant } from '@/src/models/analytics/table';

interface Props {
  draft: EntryDraft;
  locks: EntryLocks;
  grants: IneffectiveGrant[];
  isDisabled: boolean;
  onChange: (patch: Partial<EntryDraft>) => void;
}

const PermissionsFields: FC<Props> = ({ draft, locks, grants, isDisabled, onChange }) => {
  const t = useI18n();
  const id = useId();

  const lockReasons = [
    locks.isSystem && AnalyticsTableAccessI18nKey.SystemLockReason,
    locks.isEveryone && !locks.isSystem && AnalyticsTableAccessI18nKey.EveryoneLockReason,
    locks.isEnrichment && AnalyticsTableAccessI18nKey.EnrichmentLockReason,
  ].filter((reason) => reason !== false);

  return (
    <>
      <RadioGroup
        labelProps={{ label: t(AnalyticsTableAccessI18nKey.SchemaPermissions) }}
        ariaLabel={t(AnalyticsTableAccessI18nKey.SchemaPermissions)}
        value={draft.schemaAccess}
        disabled={isDisabled}
        items={[
          {
            value: SchemaAccess.None,
            label: t(AnalyticsTableAccessI18nKey.PermissionNone),
            caption: t(AnalyticsTableAccessI18nKey.NoneHint),
          },
          {
            value: SchemaAccess.Get,
            label: t(AnalyticsTableAccessI18nKey.ColGet),
            caption: t(AnalyticsTableAccessI18nKey.GetHint),
            disabled: isSchemaAccessLocked(SchemaAccess.Get, locks),
          },
          {
            value: SchemaAccess.Modify,
            label: (
              <>
                {t(AnalyticsTableAccessI18nKey.ColModify)}{' '}
                <span className="text-secondary">{t(AnalyticsTableAccessI18nKey.ModifyIncludesGet)}</span>
              </>
            ),
            caption: t(AnalyticsTableAccessI18nKey.ModifyHint),
            disabled: isSchemaAccessLocked(SchemaAccess.Modify, locks),
          },
        ]}
        onChange={(next) => onChange({ schemaAccess: next as SchemaAccess })}
      />
      <div role="group" aria-labelledby={`${id}-data`} className="flex flex-col gap-3">
        <span id={`${id}-data`}>
          <Label label={t(AnalyticsTableAccessI18nKey.DataPermissions)} />
        </span>
        <Checkbox
          id={`${id}-read`}
          labelProps={{ label: t(AnalyticsTableAccessI18nKey.ColRead) }}
          caption={t(AnalyticsTableAccessI18nKey.ReadHint)}
          isSelected={draft.canRead}
          disabled={isDisabled || isReadLocked(locks)}
          onChange={(canRead) => onChange({ canRead })}
        />
        <Checkbox
          id={`${id}-write`}
          labelProps={{ label: t(AnalyticsTableAccessI18nKey.ColWrite) }}
          caption={t(AnalyticsTableAccessI18nKey.WriteHint)}
          isSelected={draft.canWrite}
          disabled={isDisabled || isWriteLocked(locks)}
          onChange={(canWrite) => onChange({ canWrite })}
        />
      </div>
      {lockReasons.map((reason) => (
        <p key={reason} className="dial-small-text text-secondary">
          {t(reason)}
        </p>
      ))}
      {grants.map((grant) => (
        <Notification
          key={`${grant.key}:${grant.reason}`}
          role="status"
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          message={grant.message}
        />
      ))}
    </>
  );
};

export default PermissionsFields;
