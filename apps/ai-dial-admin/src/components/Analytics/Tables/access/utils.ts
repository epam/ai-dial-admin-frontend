import { DoesFilterPassParams } from 'ag-grid-community';

import { isEqual } from 'lodash';

import { ChipTranslate } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import { EVERYONE_ROLE } from '@/src/components/Analytics/Tables/access/constants';
import {
  ColumnsAccess,
  EntryDraft,
  EntryLocks,
  PrivilegeMark,
  RoleRow,
  RowsAccess,
  SchemaAccess,
} from '@/src/components/Analytics/Tables/access/models';
import { summarizeFilter } from '@/src/components/Analytics/Tables/access/row-limit';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import {
  AnalyticsTable,
  AnalyticsTableColumn,
  ColumnSelector,
  IneffectiveGrant,
  TableAccessEntry,
  TableColumnPolicy,
  TableGrantKey,
} from '@/src/models/analytics/table';

export const roleLabel = (role: string, everyoneLabel: string): string =>
  role === EVERYONE_ROLE ? everyoneLabel : role;

const compareRoles = (a: string, b: string): number => a.localeCompare(b, undefined, { sensitivity: 'base' });

const markOf = (key: TableGrantKey, privileges: TableGrantKey[]): PrivilegeMark => {
  if (privileges.includes(key)) return PrivilegeMark.Granted;

  return key === TableGrantKey.Get && privileges.includes(TableGrantKey.Modify)
    ? PrivilegeMark.Included
    : PrivilegeMark.None;
};

export const buildRoleRows = (
  roles: Record<string, TableAccessEntry>,
  ineffectiveGrants: IneffectiveGrant[],
): RoleRow[] =>
  Object.keys(roles)
    .sort(compareRoles)
    .map((role) => {
      const entry = roles[role];

      return {
        role,
        marks: {
          [TableGrantKey.Get]: markOf(TableGrantKey.Get, entry.privileges),
          [TableGrantKey.Read]: markOf(TableGrantKey.Read, entry.privileges),
          [TableGrantKey.Write]: markOf(TableGrantKey.Write, entry.privileges),
          [TableGrantKey.Modify]: markOf(TableGrantKey.Modify, entry.privileges),
        },
        isReader: entry.privileges.includes(TableGrantKey.Read),
        filter: entry.rows?.filter,
        columns: entry.columns,
        warnings: ineffectiveGrants.filter((grant) => grant.role === role).map((grant) => grant.message),
      };
    });

const schemaAccessOf = (privileges: TableGrantKey[]): SchemaAccess => {
  if (privileges.includes(TableGrantKey.Modify)) return SchemaAccess.Modify;

  return privileges.includes(TableGrantKey.Get) ? SchemaAccess.Get : SchemaAccess.None;
};

const columnsAccessOf = (columns?: TableColumnPolicy | null): ColumnsAccess => {
  if (!columns) return ColumnsAccess.NonSensitive;
  if (Array.isArray(columns)) return ColumnsAccess.Specific;

  return columns.selector === ColumnSelector.All ? ColumnsAccess.All : ColumnsAccess.NonSensitive;
};

export const isSchemaAccessLocked = (access: SchemaAccess, locks: EntryLocks): boolean => {
  if (access === SchemaAccess.Modify) return locks.isSystem || locks.isEveryone;

  return access === SchemaAccess.Get && locks.isEnrichment;
};

export const isReadLocked = ({ isEnrichment }: EntryLocks): boolean => isEnrichment;

export const isWriteLocked = ({ isSystem, isEveryone }: EntryLocks): boolean => isSystem || isEveryone;

export const withLocks = (draft: EntryDraft, locks: EntryLocks): EntryDraft => ({
  ...draft,
  schemaAccess: isSchemaAccessLocked(draft.schemaAccess, locks) ? SchemaAccess.None : draft.schemaAccess,
  canRead: draft.canRead && !isReadLocked(locks),
  canWrite: draft.canWrite && !isWriteLocked(locks),
});

export const draftFromEntry = (entry: TableAccessEntry | undefined, locks: EntryLocks): EntryDraft => {
  const privileges = entry?.privileges ?? [];

  return withLocks(
    {
      schemaAccess: schemaAccessOf(privileges),
      canRead: privileges.includes(TableGrantKey.Read),
      canWrite: privileges.includes(TableGrantKey.Write),
      columnsAccess: columnsAccessOf(entry?.columns),
      columns: Array.isArray(entry?.columns) ? entry.columns : [],
      rowsAccess: entry?.rows ? RowsAccess.Specific : RowsAccess.All,
      filter: entry?.rows?.filter ?? null,
    },
    locks,
  );
};

const SCHEMA_PRIVILEGES: Record<SchemaAccess, TableGrantKey[]> = {
  [SchemaAccess.None]: [],
  [SchemaAccess.Get]: [TableGrantKey.Get],
  [SchemaAccess.Modify]: [TableGrantKey.Modify],
};

const draftColumns = ({ columnsAccess, columns }: EntryDraft): TableColumnPolicy => {
  if (columnsAccess === ColumnsAccess.Specific) return columns;

  return { selector: columnsAccess === ColumnsAccess.All ? ColumnSelector.All : ColumnSelector.NonSensitive };
};

export const buildEntry = (
  stored: TableAccessEntry | undefined,
  draft: EntryDraft,
  isEnrichment: boolean,
): TableAccessEntry => {
  const privileges = [
    ...SCHEMA_PRIVILEGES[draft.schemaAccess],
    ...(draft.canRead ? [TableGrantKey.Read] : []),
    ...(draft.canWrite ? [TableGrantKey.Write] : []),
  ];
  if (isEnrichment) return { privileges, rows: null, columns: null };
  if (!draft.canRead) return { privileges, rows: stored?.rows ?? null, columns: stored?.columns ?? null };

  return {
    privileges,
    rows: draft.rowsAccess === RowsAccess.Specific && draft.filter ? { filter: draft.filter } : null,
    columns: draftColumns(draft),
  };
};

export const isDraftComplete = (draft: EntryDraft): boolean => {
  if (draft.schemaAccess === SchemaAccess.None && !draft.canRead && !draft.canWrite) return false;
  if (!draft.canRead) return true;

  return (
    (draft.columnsAccess !== ColumnsAccess.Specific || draft.columns.length > 0) &&
    (draft.rowsAccess !== RowsAccess.Specific || !!draft.filter)
  );
};

const comparable = (entry: TableAccessEntry): TableAccessEntry => ({
  ...entry,
  columns: Array.isArray(entry.columns) ? [...entry.columns].sort() : entry.columns,
});

export const isDraftChanged = (
  stored: TableAccessEntry | undefined,
  initial: EntryDraft,
  draft: EntryDraft,
  isEnrichment: boolean,
): boolean =>
  !isEqual(comparable(buildEntry(stored, initial, isEnrichment)), comparable(buildEntry(stored, draft, isEnrichment)));

export const isOpenToEveryone = (entry?: TableAccessEntry): boolean =>
  !!entry?.privileges.includes(TableGrantKey.Read) && !entry.rows;

export const isEntryEmpty = (entry: TableAccessEntry): boolean =>
  !entry.privileges.length && !entry.rows && !entry.columns;

const toField = (column: AnalyticsTableColumn, source: string, name: string, tag?: string): AnalyticsEntityField => ({
  name,
  type: column.type,
  enum_values: column.enum_values,
  source,
  tag,
  display_name: name === column.name ? column.display_name : undefined,
  description: column.description,
  sensitive: column.sensitive,
});

export const columnsToFields = (tableName: string, columns: AnalyticsTableColumn[]): AnalyticsEntityField[] =>
  columns.map((column) => toField(column, tableName, column.name, column.tag));

export const readableFields = (
  tableName: string,
  columns: AnalyticsTableColumn[],
  enrichments: AnalyticsTable[],
): AnalyticsEntityField[] => [
  ...columnsToFields(tableName, columns),
  ...enrichments.flatMap(({ name, columns: enriched }) =>
    (enriched ?? []).map((column) => toField(column, name, `${name}.${column.name}`, name)),
  ),
];

const readableColumnNames = (policy: TableColumnPolicy | null, fields: AnalyticsEntityField[]): string[] => {
  if (!policy) return [];
  if (Array.isArray(policy)) return policy;

  return fields
    .filter((field) => policy.selector === ColumnSelector.All || !field.sensitive)
    .map((field) => field.name);
};

const COLUMN_SELECTOR_LABELS: Record<ColumnSelector, AnalyticsTableAccessI18nKey> = {
  [ColumnSelector.All]: AnalyticsTableAccessI18nKey.AllColumns,
  [ColumnSelector.NonSensitive]: AnalyticsTableAccessI18nKey.NonSensitiveColumns,
};

export const columnsPolicyText = (policy: TableColumnPolicy, t: ChipTranslate): string =>
  Array.isArray(policy) ? policy.join(', ') : t(COLUMN_SELECTOR_LABELS[policy.selector]);

export const columnsSearchText = (
  { columns, isReader }: RoleRow,
  fields: AnalyticsEntityField[],
  t: ChipTranslate,
): string => {
  if (!columns) return '';
  if (!isReader) return `${t(AnalyticsTableAccessI18nKey.LimitKept)} ${columnsPolicyText(columns, t)}`;

  return [columnsPolicyText(columns, t), ...readableColumnNames(columns, fields)].join(' ');
};

export const rowsSearchText = (
  { filter, isReader }: RoleRow,
  fields: AnalyticsEntityField[],
  t: ChipTranslate,
): string => {
  if (filter) return summarizeFilter(filter, fields, t);

  return isReader ? t(AnalyticsTableAccessI18nKey.AllRows) : '';
};

export const passesBooleanFilter = ({
  model,
  node,
  handlerParams,
}: DoesFilterPassParams<RoleRow, unknown, string[]>): boolean =>
  !model?.length || model.includes(String(handlerParams.getValue(node)));
