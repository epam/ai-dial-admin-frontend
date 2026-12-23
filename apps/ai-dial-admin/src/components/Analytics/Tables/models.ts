import { AnalyticsTableColumn } from '@/src/models/analytics/table';

export type KeyedEnrichments = Record<string, string>;

export enum RestrictionKind {
  Rows = 'rows',
  Columns = 'columns',
}

export interface EnumEntry {
  id: string;
  value: string;
}

export interface LiveColumnEntry {
  stored: AnalyticsTableColumn | null;
  column: AnalyticsTableColumn;
  isDeleted: boolean;
}

export enum ColumnPanelMode {
  Add = 'add',
  Details = 'details',
}

export type ColumnPanelState = { mode: ColumnPanelMode.Add } | { mode: ColumnPanelMode.Details; id: string };

export enum ColumnMark {
  Nullable = 'nullable',
  Sensitive = 'sensitive',
}
