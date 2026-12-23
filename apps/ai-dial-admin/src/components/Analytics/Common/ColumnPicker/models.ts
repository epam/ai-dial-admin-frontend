import { AnalyticsEntityField } from '@/src/models/analytics/entity';

export interface ColumnGroup {
  tag: string;
  fields: AnalyticsEntityField[];
}

export interface TableColumnTree {
  groups: ColumnGroup[];
  untagged: AnalyticsEntityField[];
}
