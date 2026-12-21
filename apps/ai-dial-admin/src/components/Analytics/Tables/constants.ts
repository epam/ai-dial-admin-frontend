import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { AnalyticsTableType, TableStatus } from '@/src/models/analytics/table';

export const TABLE_TYPE_LABEL: Record<AnalyticsTableType, AnalyticsTablesI18nKey> = {
  [AnalyticsTableType.Source]: AnalyticsTablesI18nKey.TypeSource,
  [AnalyticsTableType.Enrichment]: AnalyticsTablesI18nKey.TypeEnrichment,
};

export const TABLE_STATUS_LABEL: Record<TableStatus, AnalyticsTablesI18nKey> = {
  [TableStatus.Pending]: AnalyticsTablesI18nKey.StatusPending,
  [TableStatus.Active]: AnalyticsTablesI18nKey.StatusActive,
  [TableStatus.Failed]: AnalyticsTablesI18nKey.StatusFailed,
};
