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

export const DRAFT_COLUMN_CELL_CLASS = {
  handle: 'w-6 shrink-0',
  name: 'flex-[2] min-w-[160px]',
  displayName: 'flex-[2] min-w-[140px]',
  description: 'flex-[3] min-w-[160px]',
  type: 'flex-1 min-w-[140px]',
  value: 'flex-1 min-w-[160px]',
  tag: 'flex-1 min-w-[120px]',
  toggle: 'w-20 shrink-0',
  remove: 'w-8 shrink-0',
} as const;
