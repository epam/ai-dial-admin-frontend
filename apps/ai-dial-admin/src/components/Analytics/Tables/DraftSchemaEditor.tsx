'use client';

import { FC } from 'react';

import { Notification, NotificationType, NotificationVariant, Select } from '@epam/ai-dial-ui-kit';
import { IconAlertTriangleFilled } from '@tabler/icons-react';

import DraftColumnRowsEditor from '@/src/components/Analytics/Tables/DraftColumnRowsEditor';
import ColumnPickerSelect from '@/src/components/Analytics/Common/ColumnPicker/ColumnPickerSelect';
import KeyFieldLabel from '@/src/components/Analytics/Tables/KeyFieldLabel';
import { useDraftSchemaForm } from '@/src/components/Analytics/Tables/use-draft-schema-form';
import { PARTITION_GRANULARITY_OPTIONS } from '@/src/constants/analytics/tables';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableType, PartitionGranularity, TableStatus } from '@/src/models/analytics/table';

interface Props {
  table: AnalyticsTable;
  draft: ReturnType<typeof useDraftSchemaForm>;
}

// No submit control here — Publish lives in TableDetailView's header, driven by the same `draft`.
const DraftSchemaEditor: FC<Props> = ({ table, draft }) => {
  const t = useI18n();
  const isSource = table.type === AnalyticsTableType.Source;
  const {
    form,
    update,
    orderingFields,
    partitionNames,
    identityNames,
    versionNames,
    grainFields,
    columnErrors,
    scanPairRequired,
    scanPairIncomplete,
    isGranularityMissing,
  } = draft;

  // The pair is all-or-nothing: mark whichever half is still empty, so the disabled Publish has a visible cause.
  // Once the table stores a pair, clearing both is not an escape route either — hence the separate message.
  const pairError = scanPairIncomplete
    ? t(scanPairRequired ? AnalyticsTablesI18nKey.ScanPairRequired : AnalyticsTablesI18nKey.ScanPairIncomplete)
    : '';
  const identityError = !form.identityColumn ? pairError : '';
  const versionError = !form.versionColumn ? pairError : '';

  return (
    <div className="flex flex-col gap-4">
      {table.status === TableStatus.Failed && (
        <p className="dial-small-text text-error">{t(AnalyticsTablesI18nKey.ActivationFailedHint)}</p>
      )}

      {!draft.canPublish && (
        <Notification
          variant={NotificationVariant.Info}
          type={NotificationType.SectionMessage}
          message={t(AnalyticsTablesI18nKey.PublishUnavailable)}
        />
      )}

      <div className="flex flex-col gap-2">
        <span className="dial-small-semi-text text-primary">{t(AnalyticsTablesI18nKey.Columns)}</span>
        <DraftColumnRowsEditor rows={form.columns} errors={columnErrors} onChange={(rows) => update('columns', rows)} />
      </div>

      <div className="flex flex-col gap-1">
        <span className="dial-small-semi-text text-primary">{t(AnalyticsTablesI18nKey.Keys)}</span>
        {/* The one sentence every key shares — stated here so no individual hint has to carry it. */}
        <p className="flex items-center gap-2 dial-small-text text-secondary">
          <IconAlertTriangleFilled className="shrink-0 text-warning-icon" size={14} aria-hidden />
          {t(AnalyticsTablesI18nKey.KeysNote)}
        </p>
      </div>

      {isSource ? (
        <>
          <ColumnPickerSelect
            isMultiple
            isRequired
            id="draft-ordering-key"
            className={STANDARD_CONTROL_WIDTH}
            ariaLabel={t(AnalyticsTablesI18nKey.OrderingKey)}
            label={
              <KeyFieldLabel
                label={t(AnalyticsTablesI18nKey.OrderingKey)}
                hint={t(AnalyticsTablesI18nKey.OrderingKeyHint)}
              />
            }
            placeholder={t(AnalyticsTablesI18nKey.SelectOrderingKey)}
            fields={orderingFields}
            selected={form.orderingKey}
            onChange={(v) => update('orderingKey', v)}
          />
          <Select
            id="draft-partition-col"
            className={STANDARD_CONTROL_WIDTH}
            labelProps={{
              label: (
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.PartitionColumn)}
                  hint={t(AnalyticsTablesI18nKey.PartitionColumnHint)}
                />
              ),
            }}
            options={[
              { value: '', label: t(AnalyticsTablesI18nKey.PartitionNone) },
              ...partitionNames.map((s) => ({ value: s, label: s })),
            ]}
            value={form.partitionColumn}
            onChange={(v) => update('partitionColumn', v as string)}
          />
          {form.partitionColumn && (
            <Select
              id="draft-partition-gran"
              className={STANDARD_CONTROL_WIDTH}
              labelProps={{
                label: (
                  <KeyFieldLabel
                    label={t(AnalyticsTablesI18nKey.Granularity)}
                    hint={t(AnalyticsTablesI18nKey.GranularityHint)}
                  />
                ),
                required: true,
              }}
              options={PARTITION_GRANULARITY_OPTIONS}
              value={form.granularity}
              error={isGranularityMissing ? t(AnalyticsTablesI18nKey.GranularityRequired) : ''}
              invalid={isGranularityMissing}
              onChange={(v) => update('granularity', v as PartitionGranularity | '')}
            />
          )}
          <Select
            id="draft-identity-col"
            className={STANDARD_CONTROL_WIDTH}
            labelProps={{
              label: (
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.IdentityColumn)}
                  hint={t(AnalyticsTablesI18nKey.IdentityColumnHint)}
                />
              ),
              required: scanPairRequired,
            }}
            options={[
              { value: '', label: t(AnalyticsTablesI18nKey.PartitionNone) },
              ...identityNames.map((s) => ({ value: s, label: s })),
            ]}
            value={form.identityColumn}
            error={identityError}
            invalid={Boolean(identityError)}
            onChange={(v) => update('identityColumn', v as string)}
          />
          <Select
            id="draft-version-col"
            className={STANDARD_CONTROL_WIDTH}
            labelProps={{
              label: (
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.VersionColumn)}
                  hint={t(AnalyticsTablesI18nKey.VersionColumnHint)}
                />
              ),
              required: scanPairRequired,
            }}
            options={[
              { value: '', label: t(AnalyticsTablesI18nKey.PartitionNone) },
              ...versionNames.map((s) => ({ value: s, label: s })),
            ]}
            value={form.versionColumn}
            error={versionError}
            invalid={Boolean(versionError)}
            onChange={(v) => update('versionColumn', v as string)}
          />
        </>
      ) : (
        <ColumnPickerSelect
          isRequired
          isSearchable
          id="draft-grain-key"
          className={STANDARD_CONTROL_WIDTH}
          ariaLabel={t(AnalyticsTablesI18nKey.GrainKey)}
          label={
            <KeyFieldLabel label={t(AnalyticsTablesI18nKey.GrainKey)} hint={t(AnalyticsTablesI18nKey.GrainKeyHint)} />
          }
          placeholder={t(AnalyticsTablesI18nKey.SelectGrainKey)}
          fields={grainFields}
          selected={form.grainKey ? [form.grainKey] : []}
          onChange={([name]) => update('grainKey', name ?? '')}
        />
      )}
    </div>
  );
};

export default DraftSchemaEditor;
