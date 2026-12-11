import { describe, expect, test } from 'vitest';

import {
  countCsvRecords,
  getPartialExportNotice,
  getQueryExportRowCount,
  isAllRowsExportOffered,
  parseExportRowCount,
  toExportQuery,
  toStreamedExportRequest,
  wrapSqlWithRowLimit,
} from '@/src/components/Analytics/QueryBuilder/utils/csv-export';
import { DEFAULT_PAGE_LIMIT, EXPORT_ROW_LIMIT } from '@/src/constants/analytics/query-builder';
import { QueryBuilderI18nKey } from '@/src/constants/i18n';
import { QueryMode, QueryPageType, QuerySortDirection, StructuredQuery } from '@/src/models/analytics/query';
import { CsvExportRowScope, QueryRequestKind } from '@/src/models/analytics/query-builder';

const QUERY: StructuredQuery = {
  entity: 'dial_usage_log',
  mode: QueryMode.Row,
  sort: [{ field: 'timestamp', dir: QuerySortDirection.Desc }],
};

describe('toExportQuery', () => {
  test('moves an offset page to the first 1000 rows and keeps include_total', () => {
    const exported = toExportQuery({
      ...QUERY,
      page: { type: QueryPageType.Offset, offset: 50, limit: 25, include_total: true },
    });

    expect(exported).toEqual({
      ...QUERY,
      page: { type: QueryPageType.Offset, offset: 0, limit: EXPORT_ROW_LIMIT, include_total: true },
    });
  });

  test('restarts a cursor page from the beginning', () => {
    const exported = toExportQuery({ ...QUERY, page: { type: QueryPageType.Cursor, cursor: 'abc', limit: 100 } });

    expect(exported.page).toEqual({ type: QueryPageType.Cursor, cursor: null, limit: EXPORT_ROW_LIMIT });
  });

  test('gives a query with no page an offset page without a total', () => {
    expect(toExportQuery(QUERY).page).toEqual({
      type: QueryPageType.Offset,
      offset: 0,
      limit: EXPORT_ROW_LIMIT,
      include_total: false,
    });
  });

  test('leaves the rest of the query and the original untouched', () => {
    const page = { type: QueryPageType.Offset, offset: 5, limit: 5, include_total: false } as const;
    const original = { ...QUERY, page };

    const { page: _page, ...rest } = toExportQuery(original);

    expect(rest).toEqual(QUERY);
    expect(original.page).toBe(page);
  });
});

describe('countCsvRecords', () => {
  test('counts data records after the header', () => {
    expect(countCsvRecords('id,name\r\n1,a\r\n2,b\r\n')).toBe(2);
  });

  test('counts a last record without a trailing line break', () => {
    expect(countCsvRecords('id\r\n1\r\n2')).toBe(2);
  });

  test('does not count a line break inside a quoted field', () => {
    expect(countCsvRecords('id,text\r\n1,"line one\r\nline two"\r\n2,"say ""hi"""\r\n')).toBe(2);
  });

  test('returns zero for a header-only file', () => {
    expect(countCsvRecords('id,name\r\n')).toBe(0);
  });

  test('returns zero for an empty text', () => {
    expect(countCsvRecords('')).toBe(0);
  });
});

describe('getPartialExportNotice', () => {
  test('names the file count and the total when the total is larger', () => {
    expect(getPartialExportNotice(1000, 4200)).toEqual({
      key: QueryBuilderI18nKey.ExportCsvPartialOfTotal,
      params: { count: 1000, total: 4200 },
    });
  });

  test('warns at the maximum when no total was reported', () => {
    expect(getPartialExportNotice(EXPORT_ROW_LIMIT)).toEqual({
      key: QueryBuilderI18nKey.ExportCsvPartialAtLimit,
      params: { limit: EXPORT_ROW_LIMIT },
    });
  });

  test('says nothing for a file under the maximum', () => {
    expect(getPartialExportNotice(999)).toBeNull();
  });

  test('says nothing when the total matches the file', () => {
    expect(getPartialExportNotice(1000, 1000)).toBeNull();
  });
});

describe('parseExportRowCount', () => {
  test('reads a whole number of at least 1, ignoring surrounding spaces', () => {
    expect(parseExportRowCount('1')).toBe(1);
    expect(parseExportRowCount(' 20000 ')).toBe(20000);
  });

  test('rejects an empty value, zero, a negative, a fraction and text', () => {
    ['', '0', '-5', '2.5', '1e3', 'ten'].forEach((value) => expect(parseExportRowCount(value)).toBeNull());
  });

  test('rejects a number beyond the safe integer range', () => {
    expect(parseExportRowCount('9007199254740993')).toBeNull();
  });
});

describe('getQueryExportRowCount', () => {
  test('takes the limit of the run page', () => {
    expect(getQueryExportRowCount({ ...QUERY, page: { type: QueryPageType.Cursor, cursor: 'abc', limit: 250 } })).toBe(
      250,
    );
  });

  test('falls back to the default page size for a query with no page', () => {
    expect(getQueryExportRowCount(QUERY)).toBe(DEFAULT_PAGE_LIMIT);
  });
});

describe('wrapSqlWithRowLimit', () => {
  test('wraps the statement so only its first rows are returned', () => {
    expect(wrapSqlWithRowLimit('SELECT trace_id FROM dial_usage_log ORDER BY trace_id', 10)).toBe(
      'SELECT * FROM (\nSELECT trace_id FROM dial_usage_log ORDER BY trace_id\n) AS export_rows LIMIT 10',
    );
  });

  test('drops trailing semicolons and whitespace', () => {
    expect(wrapSqlWithRowLimit('SELECT 1 ;\n ; \n', 5)).toBe('SELECT * FROM (\nSELECT 1\n) AS export_rows LIMIT 5');
  });

  test('keeps a trailing line comment from swallowing the closing bracket', () => {
    expect(wrapSqlWithRowLimit('SELECT 1 -- note', 5)).toBe(
      'SELECT * FROM (\nSELECT 1 -- note\n) AS export_rows LIMIT 5',
    );
  });
});

describe('isAllRowsExportOffered', () => {
  const sqlRequest = (sql: string) => ({ kind: QueryRequestKind.Sql as const, sql });

  test('offers all rows for a structured query', () => {
    expect(isAllRowsExportOffered({ kind: QueryRequestKind.Structured, query: QUERY })).toBe(true);
  });

  test.each([
    ['no LIMIT or OFFSET', 'SELECT trace_id FROM dial_usage_log'],
    ['a LIMIT in a subquery only', 'SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t'],
    ['a trailing LIMIT', 'SELECT trace_id FROM dial_usage_log LIMIT 500'],
    ['a trailing LIMIT and OFFSET', 'SELECT trace_id FROM dial_usage_log LIMIT 500 OFFSET 10;'],
    ['a trailing OFFSET', 'SELECT trace_id FROM dial_usage_log OFFSET 10'],
  ])('offers all rows for a statement with %s', (_, sql) => {
    expect(isAllRowsExportOffered(sqlRequest(sql))).toBe(true);
  });

  test.each([
    ['a UNION', 'SELECT 1 UNION ALL SELECT 2 LIMIT 5'],
    ['a CTE', 'WITH x AS (SELECT 1) SELECT * FROM x LIMIT 5'],
    ['a LIMIT that is not the last clause', 'SELECT 1 LIMIT 5 SETTINGS max_threads = 1'],
    ['a LIMIT that is not a plain number', 'SELECT 1 LIMIT 2 + 3'],
    ['unreadable text', "SELECT 'unterminated LIMIT 5"],
  ])('does not offer all rows for a statement with %s', (_, sql) => {
    expect(isAllRowsExportOffered(sqlRequest(sql))).toBe(false);
  });
});

describe('toStreamedExportRequest', () => {
  const structured = {
    kind: QueryRequestKind.Structured as const,
    query: { ...QUERY, page: { type: QueryPageType.Offset as const, offset: 50, limit: 25, include_total: true } },
  };
  const sql = { kind: QueryRequestKind.Sql as const, sql: 'SELECT trace_id FROM dial_usage_log LIMIT 500' };

  test('removes the page of a structured query for all rows', () => {
    expect(toStreamedExportRequest(structured, { scope: CsvExportRowScope.All })).toEqual({
      kind: QueryRequestKind.Structured,
      query: { ...QUERY, page: undefined },
    });
  });

  test('gives a structured query a first offset page of the chosen size', () => {
    expect(toStreamedExportRequest(structured, { scope: CsvExportRowScope.First, rowCount: 20000 })).toEqual({
      kind: QueryRequestKind.Structured,
      query: { ...QUERY, page: { type: QueryPageType.Offset, offset: 0, limit: 20000, include_total: false } },
    });
  });

  test('removes the LIMIT of a statement for all rows', () => {
    expect(toStreamedExportRequest(sql, { scope: CsvExportRowScope.All })).toEqual({
      kind: QueryRequestKind.Sql,
      sql: 'SELECT trace_id FROM dial_usage_log',
    });
  });

  test('removes the LIMIT and the OFFSET of a statement for all rows', () => {
    const paged = {
      kind: QueryRequestKind.Sql as const,
      sql: 'SELECT trace_id FROM t ORDER BY id LIMIT 500 OFFSET 100',
    };

    expect(toStreamedExportRequest(paged, { scope: CsvExportRowScope.All })).toEqual({
      kind: QueryRequestKind.Sql,
      sql: 'SELECT trace_id FROM t ORDER BY id',
    });
  });

  test('removes the OFFSET of a statement that has no LIMIT for all rows', () => {
    const offset = { kind: QueryRequestKind.Sql as const, sql: 'SELECT trace_id FROM t ORDER BY id OFFSET 100' };

    expect(toStreamedExportRequest(offset, { scope: CsvExportRowScope.All })).toEqual({
      kind: QueryRequestKind.Sql,
      sql: 'SELECT trace_id FROM t ORDER BY id',
    });
  });

  test('sends a statement with no top-level LIMIT or OFFSET unchanged for all rows', () => {
    const nested = {
      kind: QueryRequestKind.Sql as const,
      sql: 'SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t',
    };

    expect(toStreamedExportRequest(nested, { scope: CsvExportRowScope.All })).toEqual(nested);
  });

  test('builds no request for all rows of a statement whose LIMIT cannot be removed', () => {
    const union = { kind: QueryRequestKind.Sql as const, sql: 'SELECT 1 UNION ALL SELECT 2 LIMIT 5' };

    expect(toStreamedExportRequest(union, { scope: CsvExportRowScope.All })).toBeNull();
  });

  test('wraps a statement for the first rows', () => {
    expect(toStreamedExportRequest(sql, { scope: CsvExportRowScope.First, rowCount: 10 })).toEqual({
      kind: QueryRequestKind.Sql,
      sql: wrapSqlWithRowLimit(sql.sql, 10),
    });
  });

  test('wraps a statement with a LIMIT that cannot be removed for the first rows', () => {
    const union = { kind: QueryRequestKind.Sql as const, sql: 'SELECT 1 UNION ALL SELECT 2 LIMIT 5' };

    expect(toStreamedExportRequest(union, { scope: CsvExportRowScope.First, rowCount: 3 })).toEqual({
      kind: QueryRequestKind.Sql,
      sql: wrapSqlWithRowLimit(union.sql, 3),
    });
  });
});
