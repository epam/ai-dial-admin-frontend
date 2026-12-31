import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { TableGrantKey } from '@/src/models/analytics/table';

export const EVERYONE_ROLE = '*';

export const PRIVILEGE_COLUMNS: Array<{ key: TableGrantKey; label: AnalyticsTableAccessI18nKey }> = [
  { key: TableGrantKey.Get, label: AnalyticsTableAccessI18nKey.ColGet },
  { key: TableGrantKey.Modify, label: AnalyticsTableAccessI18nKey.ColModify },
  { key: TableGrantKey.Read, label: AnalyticsTableAccessI18nKey.ColRead },
  { key: TableGrantKey.Write, label: AnalyticsTableAccessI18nKey.ColWrite },
];
