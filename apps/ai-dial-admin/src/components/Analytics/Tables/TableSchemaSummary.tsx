'use client';

import { FC } from 'react';

import { LabelledText } from '@epam/ai-dial-ui-kit';

import KeyFieldLabel from '@/src/components/Analytics/Tables/KeyFieldLabel';
import { capitalize } from '@/src/constants/analytics/tables';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableType, TableStatus } from '@/src/models/analytics/table';

interface Props {
  table: AnalyticsTable;
}

const TableSchemaSummary: FC<Props> = ({ table }) => {
  const t = useI18n();

  const isActive = table.status === TableStatus.Active;
  const isEnrichment = table.type === AnalyticsTableType.Enrichment;

  // ACTIVE-only apart from an enrichment's source table: a draft's keys live in DraftSchemaEditor as editable
  // inputs, but the source table has no such input — it is fixed at create — so it shows at any status.
  if (!isActive && !isEnrichment) return null;

  return (
    <div className="flex flex-wrap gap-8 mb-6">
      {table.type === AnalyticsTableType.Source ? (
        <>
          {!!table.ordering_key?.length && (
            <LabelledText
              label={
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.OrderingKey)}
                  hint={t(AnalyticsTablesI18nKey.OrderingKeyHint)}
                />
              }
              text={table.ordering_key.join(', ')}
            />
          )}
          {table.partition_by && (
            <>
              <LabelledText
                label={
                  <KeyFieldLabel
                    label={t(AnalyticsTablesI18nKey.PartitionColumn)}
                    hint={t(AnalyticsTablesI18nKey.PartitionColumnHint)}
                  />
                }
                text={table.partition_by.column}
              />
              <LabelledText
                label={
                  <KeyFieldLabel
                    label={t(AnalyticsTablesI18nKey.Granularity)}
                    hint={t(AnalyticsTablesI18nKey.GranularityHint)}
                  />
                }
                text={capitalize(table.partition_by.granularity)}
              />
            </>
          )}
          {table.identity_column && (
            <LabelledText
              label={
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.IdentityColumn)}
                  hint={t(AnalyticsTablesI18nKey.IdentityColumnHint)}
                />
              }
              text={table.identity_column}
            />
          )}
          {table.version_column && (
            <LabelledText
              label={
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.VersionColumn)}
                  hint={t(AnalyticsTablesI18nKey.VersionColumnHint)}
                />
              }
              text={table.version_column}
            />
          )}
          {!table.identity_column && !table.version_column && (
            <p className="dial-small-text text-secondary">{t(AnalyticsTablesI18nKey.NotScannable)}</p>
          )}
        </>
      ) : (
        <>
          {/* No KeyFieldLabel hint: unlike the keys beside it, the source table is not chosen on the
                draft surface — it is fixed at create — so there is no explanation to keep in step. */}
          {table.source_table && (
            <LabelledText label={t(AnalyticsTablesI18nKey.SourceTable)} text={table.source_table} />
          )}
          {!!table.grain?.grain_key && (
            <LabelledText
              label={
                <KeyFieldLabel
                  label={t(AnalyticsTablesI18nKey.GrainKey)}
                  hint={t(AnalyticsTablesI18nKey.GrainKeyHint)}
                />
              }
              text={table.grain.grain_key}
            />
          )}
        </>
      )}
    </div>
  );
};

export default TableSchemaSummary;
