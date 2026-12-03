'use client';
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- a long list scrolls inside its notice and must be keyboard accessible. */
import { Checkbox, Notification, NotificationType, NotificationVariant } from '@epam/ai-dial-ui-kit';
import { FC } from 'react';

import {
  getAnalyticsImportEffects,
  getReusedNames,
  hasFailRow,
  hasNoTablesOrPipelines,
  hasPlannedChanges,
} from '@/src/components/ImportConfig/ConfigurationPreview/analytics-import.utils';
import {
  AnalyticsImportEffectsNoticeProps,
  AnalyticsImportScrollableListProps,
} from '@/src/components/ImportConfig/ConfigurationPreview/models';
import { ImportI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import {
  CatalogEnvSpecificValue,
  CatalogImportPreview,
  CatalogImportResult,
} from '@/src/models/analytics/catalog-import';
import { CatalogImportOutcome, CatalogResolutionPolicy } from '@/src/types/analytics/import';

interface Props {
  policy: CatalogResolutionPolicy;
  preview?: CatalogImportPreview;
  result?: CatalogImportResult;
  isAccessIncluded: boolean;
  isReusedNamesAcknowledged: boolean;
  onChangeReusedNamesAcknowledged: (isAcknowledged: boolean) => void;
}

const getEnvSpecificLabel = (
  { type, name, field, value, target_value, kept }: CatalogEnvSpecificValue,
  t: (key: string, params?: Record<string, string>) => string,
): string => {
  const label = `${type} ${name} · ${field}: ${value ?? t(ImportI18nKey.AnalyticsEnvNotSet)}`;
  if (target_value == null) return label;
  const targetKey = kept ? ImportI18nKey.AnalyticsEnvTargetKept : ImportI18nKey.AnalyticsEnvTargetReplaced;
  return `${label} (${t(targetKey, { value: target_value })})`;
};

const ScrollableList: FC<AnalyticsImportScrollableListProps> = ({ label, children }) => (
  <div role="region" aria-label={label} tabIndex={0} className="max-h-40 overflow-y-auto">
    <ul className="list-disc pl-4">{children}</ul>
  </div>
);

const PREVIEW_EFFECTS_TITLE_KEYS: Partial<Record<CatalogResolutionPolicy, string>> = {
  [CatalogResolutionPolicy.OVERWRITE]: ImportI18nKey.AnalyticsEffectsAfterImport,
  [CatalogResolutionPolicy.SKIP_IF_EXISTS]: ImportI18nKey.AnalyticsEffectsIfOverride,
};

const EffectsNotice: FC<AnalyticsImportEffectsNoticeProps> = ({ source, title }) => {
  const t = useI18n();
  const effects = getAnalyticsImportEffects(source, t);
  if (!effects.length) return null;
  return (
    <Notification
      type={NotificationType.SectionMessage}
      variant={NotificationVariant.Warning}
      title={title}
      message={
        <ScrollableList label={title}>
          {effects.map(({ pipeline, label }) => (
            <li key={`${pipeline}:${label}`}>{`${pipeline}: ${label}`}</li>
          ))}
        </ScrollableList>
      }
    />
  );
};

const AnalyticsImportNotices: FC<Props> = ({
  policy,
  preview,
  result,
  isAccessIncluded,
  isReusedNamesAcknowledged,
  onChangeReusedNamesAcknowledged,
}) => {
  const t = useI18n();

  if (result) {
    switch (result.outcome) {
      case CatalogImportOutcome.COMPLETED:
        return (
          <>
            <Notification
              type={NotificationType.SectionMessage}
              variant={NotificationVariant.Success}
              title={t(ImportI18nKey.AnalyticsResultCompleted)}
              message={t(
                isAccessIncluded
                  ? ImportI18nKey.AnalyticsResultPipelinesReminder
                  : ImportI18nKey.AnalyticsResultCompletedReminder,
              )}
            />
            <EffectsNotice source={result} title={t(ImportI18nKey.AnalyticsEffectsAfterImport)} />
          </>
        );
      case CatalogImportOutcome.ROLLED_BACK:
        return (
          <Notification
            type={NotificationType.SectionMessage}
            variant={NotificationVariant.Error}
            message={t(ImportI18nKey.AnalyticsResultRolledBack)}
          />
        );
      default:
        return (
          <Notification
            type={NotificationType.SectionMessage}
            variant={NotificationVariant.Error}
            message={t(ImportI18nKey.AnalyticsResultRollbackFailed)}
          />
        );
    }
  }

  if (!preview) {
    return null;
  }

  const reusedNames = getReusedNames(preview);
  const previewEffectsTitleKey = PREVIEW_EFFECTS_TITLE_KEYS[policy];

  return (
    <>
      {!!preview.validation_errors?.length && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Error}
          title={t(ImportI18nKey.AnalyticsValidationErrorsHeading)}
          message={
            <ul className="list-disc pl-4">
              {preview.validation_errors.map((error, index) => (
                // The service may report the same message twice, so the text alone is not a unique key.
                <li key={`${index}:${error}`}>{error}</li>
              ))}
            </ul>
          }
        />
      )}
      {!isAccessIncluded && hasNoTablesOrPipelines(preview) && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Info}
          message={t(ImportI18nKey.AnalyticsNoObjectsWithoutAccess)}
        />
      )}
      {policy === CatalogResolutionPolicy.FAIL_IF_EXISTS && hasFailRow(preview) && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          message={t(ImportI18nKey.AnalyticsSkipHint)}
        />
      )}
      {policy === CatalogResolutionPolicy.SKIP_IF_EXISTS && hasPlannedChanges(preview) && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Info}
          message={t(ImportI18nKey.AnalyticsSkipPreviewsOverride)}
        />
      )}
      {previewEffectsTitleKey && <EffectsNotice source={preview} title={t(previewEffectsTitleKey)} />}
      {!!preview.env_specific?.length && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Info}
          title={t(ImportI18nKey.AnalyticsEnvSpecificHeading)}
          message={
            <ScrollableList label={t(ImportI18nKey.AnalyticsEnvSpecificHeading)}>
              {preview.env_specific.map((item) => (
                <li key={`${item.type}:${item.name}:${item.field}`}>{getEnvSpecificLabel(item, t)}</li>
              ))}
            </ScrollableList>
          }
        />
      )}
      {!!reusedNames.length && (
        <Checkbox
          id="acknowledgeReusedNames"
          isSelected={isReusedNamesAcknowledged}
          labelProps={{ label: t(ImportI18nKey.AnalyticsReusedNamesConfirm, { names: reusedNames.join(', ') }) }}
          onChange={() => onChangeReusedNamesAcknowledged(!isReusedNamesAcknowledged)}
        />
      )}
    </>
  );
};

export default AnalyticsImportNotices;
