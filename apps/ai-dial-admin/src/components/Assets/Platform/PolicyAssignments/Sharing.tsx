'use client';

import { Checkbox, CaptionText, Notification, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';
import { FC, useId } from 'react';

import { SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { getSharingSummaryKey, hasSharingChanged } from '@/src/utils/policies/per';

interface Props {
  sharing: SharingDraft;
  /** "All models" counts per model, which only changes the wording of the summary. */
  isAllModels: boolean;
  /** Sharing as stored; given on the detail view only, where changing it restarts the count. */
  loaded?: SharingDraft;
  /** Locks the section for an edit the user may not make, on top of the read-only admin lock. */
  isDisabled?: boolean;
  onChange: (sharing: SharingDraft) => void;
}

/** How one limit is split: by person, by deployment, both, or neither (one limit for everyone assigned). */
const Sharing: FC<Props> = ({ sharing, isAllModels, loaded, isDisabled = false, onChange }) => {
  const t = useI18n();
  const summaryId = useId();
  const isReadOnly = useIsReadOnlyAdmin() || isDisabled;
  const isRestartShown = loaded != null && hasSharingChanged(loaded, sharing);

  if (sharing.rawPer) {
    return (
      <div className="flex flex-col gap-y-2">
        <ul className="flex flex-col gap-y-1" aria-label={t(PolicyAssignmentsI18nKey.Sharing)}>
          {sharing.rawPer.map((entry) => (
            <li key={entry} className="dial-small-text text-primary">
              {entry}
            </li>
          ))}
        </ul>
        <CaptionText text={t(PolicyAssignmentsI18nKey.SharingUnsupported)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-y-2">
      <div
        role="group"
        aria-label={t(PolicyAssignmentsI18nKey.Sharing)}
        aria-describedby={summaryId}
        className="flex flex-col gap-y-2"
      >
        <Checkbox
          id="sharing-per-subject"
          labelProps={{ label: t(PolicyAssignmentsI18nKey.SharingPerSubject) }}
          isSelected={sharing.isPerSubject}
          disabled={isReadOnly}
          onChange={(isPerSubject) => onChange({ ...sharing, isPerSubject })}
        />
        <Checkbox
          id="sharing-per-object"
          labelProps={{ label: t(PolicyAssignmentsI18nKey.SharingPerObject) }}
          isSelected={sharing.isPerObject}
          disabled={isReadOnly}
          onChange={(isPerObject) => onChange({ ...sharing, isPerObject })}
        />
      </div>
      <CaptionText id={summaryId} text={t(getSharingSummaryKey(sharing, isAllModels))} />
      {isRestartShown && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          message={t(PolicyAssignmentsI18nKey.SharingRestart)}
        />
      )}
    </div>
  );
};

export default Sharing;
