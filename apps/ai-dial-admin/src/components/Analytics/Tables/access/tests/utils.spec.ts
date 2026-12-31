import { describe, expect, test } from 'vitest';

import {
  ColumnsAccess,
  EntryDraft,
  EntryLocks,
  PrivilegeMark,
  RowsAccess,
  SchemaAccess,
} from '@/src/components/Analytics/Tables/access/models';
import {
  buildEntry,
  buildRoleRows,
  columnsSearchText,
  columnsToFields,
  draftFromEntry,
  isDraftChanged,
  isDraftComplete,
  isEntryEmpty,
  isOpenToEveryone,
  readableFields,
  roleLabel,
  rowsSearchText,
  withLocks,
} from '@/src/components/Analytics/Tables/access/utils';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { QueryExprType, QueryFilterNode, QueryOperator, QueryValueType } from '@/src/models/analytics/query';
import {
  AnalyticsTableColumn,
  AnalyticsTableType,
  ColumnSelector,
  IneffectiveGrant,
  IneffectiveGrantReason,
  TableAccessEntry,
  TableGrantKey,
} from '@/src/models/analytics/table';

const { Get, Read, Write, Modify } = TableGrantKey;
const ALL = { selector: ColumnSelector.All };
const NON_SENSITIVE = { selector: ColumnSelector.NonSensitive };

const filter: QueryFilterNode = {
  op: QueryOperator.Eq,
  args: [
    { type: QueryExprType.Field, name: 'region' },
    { type: QueryExprType.Value, value_type: QueryValueType.String, value: 'EU' },
  ],
};

const entry = (privileges: TableGrantKey[], over: Partial<TableAccessEntry> = {}): TableAccessEntry => ({
  privileges,
  rows: null,
  columns: null,
  ...over,
});

const NO_LOCKS: EntryLocks = { isSystem: false, isEveryone: false, isEnrichment: false };

const draft = (over: Partial<EntryDraft> = {}): EntryDraft => ({ ...draftFromEntry(undefined, NO_LOCKS), ...over });

const COLUMNS: AnalyticsTableColumn[] = [
  { source_name: 'r', name: 'region', type: AnalyticsFieldType.String, tag: 'dimension', display_name: 'Region' },
  { source_name: 'e', name: 'user_email', type: AnalyticsFieldType.String, sensitive: true },
];

const FIELDS = readableFields('events', COLUMNS, [
  {
    name: 'owners',
    type: AnalyticsTableType.Enrichment,
    columns: [{ source_name: 'o', name: 'owner', type: AnalyticsFieldType.String }],
  },
]);

const t = (key: string) => key;

describe('buildRoleRows', () => {
  test('lists one row per role entry, sorted by name', () => {
    const rows = buildRoleRows({ b: entry([Read]), A: entry([Get]), '*': entry([Get]) }, []);

    expect(rows.map((row) => row.role)).toEqual(['*', 'A', 'b']);
  });

  test('marks Get as included in Modify, and never as held through Read', () => {
    const [modifier, reader] = buildRoleRows({ a: entry([Modify]), b: entry([Read]) }, []);

    expect(modifier.marks[Get]).toBe(PrivilegeMark.Included);
    expect(modifier.marks[Modify]).toBe(PrivilegeMark.Granted);
    expect(reader.marks[Get]).toBe(PrivilegeMark.None);
    expect(reader.marks[Read]).toBe(PrivilegeMark.Granted);
  });

  test('carries the limits of a role that lost Read', () => {
    const [row] = buildRoleRows({ a: entry([Write], { rows: { filter }, columns: ['region'] }) }, []);

    expect(row).toMatchObject({ isReader: false, filter, columns: ['region'] });
  });

  test('gives each role the messages of its own ineffective grants only', () => {
    const grant = (role: string): IneffectiveGrant => ({
      role,
      key: Read,
      reason: IneffectiveGrantReason.AlreadyGlobal,
      message: `about ${role}`,
    });

    const rows = buildRoleRows({ a: entry([Read]), b: entry([Read]) }, [grant('a')]);

    expect(rows.map((row) => row.warnings)).toEqual([['about a'], []]);
  });
});

describe('draftFromEntry', () => {
  test('starts a new role at None, no data permission and non-sensitive columns', () => {
    expect(draftFromEntry(undefined, NO_LOCKS)).toEqual({
      schemaAccess: SchemaAccess.None,
      canRead: false,
      canWrite: false,
      columnsAccess: ColumnsAccess.NonSensitive,
      columns: [],
      rowsAccess: RowsAccess.All,
      filter: null,
    });
  });

  test('shows an entry with get and modify as Modify', () => {
    expect(draftFromEntry(entry([Get, Modify]), NO_LOCKS).schemaAccess).toBe(SchemaAccess.Modify);
    expect(draftFromEntry(entry([Get]), NO_LOCKS).schemaAccess).toBe(SchemaAccess.Get);
  });

  test.each([
    [ColumnsAccess.All, ALL, []],
    [ColumnsAccess.NonSensitive, NON_SENSITIVE, []],
    [ColumnsAccess.Specific, ['region'], ['region']],
  ])('reads the %s column access', (columnsAccess, columns, chosen) => {
    expect(draftFromEntry(entry([Read], { columns }), NO_LOCKS)).toMatchObject({ columnsAccess, columns: chosen });
  });
});

describe('withLocks', () => {
  const full = draft({ schemaAccess: SchemaAccess.Modify, canRead: true, canWrite: true });

  test.each([['isSystem'], ['isEveryone']] as const)('%s takes Modify and Write away', (lock) => {
    expect(withLocks(full, { ...NO_LOCKS, [lock]: true })).toMatchObject({
      schemaAccess: SchemaAccess.None,
      canRead: true,
      canWrite: false,
    });
  });

  test('an enrichment takes Get and Read away', () => {
    const locks = { ...NO_LOCKS, isEnrichment: true };

    expect(withLocks(full, locks)).toMatchObject({ schemaAccess: SchemaAccess.Modify, canRead: false, canWrite: true });
    expect(withLocks(draft({ schemaAccess: SchemaAccess.Get }), locks).schemaAccess).toBe(SchemaAccess.None);
  });
});

describe('buildEntry', () => {
  test('stores Read without Get and Modify without Get', () => {
    expect(buildEntry(undefined, draft({ canRead: true }), false).privileges).toEqual([Read]);
    expect(buildEntry(undefined, draft({ schemaAccess: SchemaAccess.Modify }), false).privileges).toEqual([Modify]);
  });

  test.each([
    [ColumnsAccess.All, ALL],
    [ColumnsAccess.NonSensitive, NON_SENSITIVE],
    [ColumnsAccess.Specific, ['region', 'dropped']],
  ])('always sends columns with Read: %s', (columnsAccess, expected) => {
    const built = buildEntry(undefined, draft({ canRead: true, columnsAccess, columns: ['region', 'dropped'] }), false);

    expect(built.columns).toEqual(expected);
  });

  test('sends the row limit of Specific rows and null for All rows', () => {
    const stored = entry([Read], { rows: { filter }, columns: ALL });

    expect(buildEntry(stored, draft({ canRead: true, rowsAccess: RowsAccess.Specific, filter }), false).rows).toEqual({
      filter,
    });
    expect(buildEntry(stored, draft({ canRead: true, filter }), false).rows).toBeNull();
  });

  test('sends the stored limits back while Read is off', () => {
    const stored = entry([Read], { rows: { filter }, columns: ['region'] });

    expect(buildEntry(stored, draft({ canWrite: true, columnsAccess: ColumnsAccess.All }), false)).toEqual(
      entry([Write], { rows: { filter }, columns: ['region'] }),
    );
    expect(buildEntry(undefined, draft({ canWrite: true }), false)).toEqual(entry([Write]));
  });

  test('sends no limits for an enrichment', () => {
    const stored = entry([Write], { rows: { filter }, columns: ['region'] });

    expect(buildEntry(stored, draft({ schemaAccess: SchemaAccess.Modify, canWrite: true }), true)).toEqual(
      entry([Modify, Write]),
    );
  });
});

describe('isDraftComplete', () => {
  test.each<[string, Partial<EntryDraft>, boolean]>([
    ['no permission', {}, false],
    ['Get alone', { schemaAccess: SchemaAccess.Get }, true],
    ['Read with the defaults', { canRead: true }, true],
    ['Specific columns with none chosen', { canRead: true, columnsAccess: ColumnsAccess.Specific }, false],
    ['Specific rows with no filter', { canRead: true, rowsAccess: RowsAccess.Specific }, false],
    ['an unfinished limit hidden without Read', { canWrite: true, rowsAccess: RowsAccess.Specific }, true],
  ])('%s', (_name, over, expected) => {
    expect(isDraftComplete(draft(over))).toBe(expected);
  });
});

describe('isDraftChanged', () => {
  const stored = entry([Read], { columns: ['region', 'user_email'] });
  const initial = draftFromEntry(stored, NO_LOCKS);
  const isChanged = (over: Partial<EntryDraft>) => isDraftChanged(stored, initial, { ...initial, ...over }, false);

  test('sees no change in the same choices or in another order of columns', () => {
    expect(isChanged({})).toBe(false);
    expect(isChanged({ columns: ['user_email', 'region'] })).toBe(false);
  });

  test('sees a changed permission and a changed column', () => {
    expect(isChanged({ canWrite: true })).toBe(true);
    expect(isChanged({ columns: ['region'] })).toBe(true);
  });
});

describe('isOpenToEveryone', () => {
  test('is true only for an entry that holds read with no row limit', () => {
    expect(isOpenToEveryone(entry([Read]))).toBe(true);
    expect(isOpenToEveryone(entry([Read], { rows: { filter } }))).toBe(false);
    expect(isOpenToEveryone(entry([Get]))).toBe(false);
    expect(isOpenToEveryone()).toBe(false);
  });
});

describe('isEntryEmpty', () => {
  test('is true only when no privilege, row limit or column limit is left', () => {
    expect(isEntryEmpty(entry([]))).toBe(true);
    expect(isEntryEmpty(entry([Get]))).toBe(false);
    expect(isEntryEmpty(entry([], { rows: { filter } }))).toBe(false);
    expect(isEntryEmpty(entry([], { columns: ['region'] }))).toBe(false);
  });
});

describe('fields', () => {
  test('maps every stored column to a field of the table, sensitive ones included', () => {
    expect(columnsToFields('events', COLUMNS)).toEqual([
      expect.objectContaining({ name: 'region', source: 'events', tag: 'dimension', display_name: 'Region' }),
      expect.objectContaining({ name: 'user_email', sensitive: true }),
    ]);
  });

  test('adds enrichment columns under the name and the tag of their enrichment', () => {
    expect(FIELDS.at(-1)).toMatchObject({ name: 'owners.owner', source: 'owners', tag: 'owners' });
  });
});

describe('search text', () => {
  const rowOf = (over: Partial<TableAccessEntry>, privileges = [Read]) =>
    buildRoleRows({ a: entry(privileges, over) }, [])[0];

  test('finds every column behind All columns and only non-sensitive ones behind the other selector', () => {
    const all = columnsSearchText(rowOf({ columns: ALL }), FIELDS, t);
    const nonSensitive = columnsSearchText(rowOf({ columns: NON_SENSITIVE }), FIELDS, t);

    expect(all).toContain('user_email');
    expect(all).toContain('owners.owner');
    expect(nonSensitive).toContain('region');
    expect(nonSensitive).not.toContain('user_email');
  });

  test('says All rows for a reader without a limit and nothing for a role that does not read', () => {
    expect(rowsSearchText(rowOf({}), FIELDS, t)).toBe(AnalyticsTableAccessI18nKey.AllRows);
    expect(rowsSearchText(rowOf({}, [Write]), FIELDS, t)).toBe('');
    expect(rowsSearchText(rowOf({ rows: { filter } }), FIELDS, t)).toContain("Region querybuilder.operatoreq 'EU'");
  });
});

describe('roleLabel', () => {
  test('labels the everyone grantee and leaves a provider role as its name', () => {
    expect(roleLabel('*', 'Everyone')).toBe('Everyone');
    expect(roleLabel('team-x', 'Everyone')).toBe('team-x');
  });
});
