import { describe, expect, test } from 'vitest';

import {
  removeTrailingLimitOffset,
  scanTopLevelTokens,
} from '@/src/components/Analytics/QueryBuilder/utils/sql-top-level';
import { SqlLimitRefusal, SqlRowLimitRemovalKind, SqlTokenKind } from '@/src/models/analytics/query-builder';

const removed = (sql: string) => ({ kind: SqlRowLimitRemovalKind.Removed, sql });
const refused = (reason: SqlLimitRefusal) => ({ kind: SqlRowLimitRemovalKind.Refused, reason });
const UNCHANGED = { kind: SqlRowLimitRemovalKind.Unchanged };

describe('scanTopLevelTokens', () => {
  test('lists the words and symbols outside parentheses with their offsets', () => {
    expect(scanTopLevelTokens('SELECT a, b')).toEqual([
      { kind: SqlTokenKind.Word, text: 'SELECT', start: 0 },
      { kind: SqlTokenKind.Word, text: 'a', start: 7 },
      { kind: SqlTokenKind.Symbol, text: ',', start: 8 },
      { kind: SqlTokenKind.Word, text: 'b', start: 10 },
    ]);
  });

  test('collapses a parenthesised group into one token, whatever it holds', () => {
    expect(scanTopLevelTokens('FROM (SELECT 1 LIMIT 5) AS t')).toEqual([
      { kind: SqlTokenKind.Word, text: 'FROM', start: 0 },
      { kind: SqlTokenKind.Group, text: '(SELECT 1 LIMIT 5)', start: 5 },
      { kind: SqlTokenKind.Word, text: 'AS', start: 24 },
      { kind: SqlTokenKind.Word, text: 't', start: 27 },
    ]);
  });

  test('keeps a quoted string or identifier as one token, with a doubled quote inside', () => {
    expect(scanTopLevelTokens(`'a LIMIT 5' "it""s" \`x y\``)).toEqual([
      { kind: SqlTokenKind.Quoted, text: "'a LIMIT 5'", start: 0 },
      { kind: SqlTokenKind.Quoted, text: '"it""s"', start: 12 },
      { kind: SqlTokenKind.Quoted, text: '`x y`', start: 20 },
    ]);
  });

  test('skips line and block comments', () => {
    expect(scanTopLevelTokens('a -- LIMIT 5\n/* OFFSET 1 */ b')).toEqual([
      { kind: SqlTokenKind.Word, text: 'a', start: 0 },
      { kind: SqlTokenKind.Word, text: 'b', start: 28 },
    ]);
  });

  test('skips a line comment that runs to the end of the text', () => {
    expect(scanTopLevelTokens('a -- the end')).toEqual([{ kind: SqlTokenKind.Word, text: 'a', start: 0 }]);
  });

  test.each([
    ['an unclosed parenthesis', 'SELECT (1'],
    ['a closing parenthesis with no opening', 'SELECT 1)'],
    ['an unterminated string', "SELECT 'a"],
    ['an unterminated block comment', 'SELECT 1 /* a'],
  ])('returns null for %s', (_, sql) => {
    expect(scanTopLevelTokens(sql)).toBeNull();
  });
});

describe('removeTrailingLimitOffset', () => {
  test.each([
    ['a LIMIT alone', 'SELECT trace_id FROM dial_usage_log LIMIT 500', 'SELECT trace_id FROM dial_usage_log'],
    [
      'an OFFSET alone',
      'SELECT trace_id FROM dial_usage_log ORDER BY request_time OFFSET 100',
      'SELECT trace_id FROM dial_usage_log ORDER BY request_time',
    ],
    [
      'a LIMIT with an OFFSET',
      'SELECT trace_id FROM dial_usage_log ORDER BY request_time LIMIT 500 OFFSET 100',
      'SELECT trace_id FROM dial_usage_log ORDER BY request_time',
    ],
    ['lower-case keywords', 'select 1 limit 5 offset 2', 'select 1'],
    ['trailing semicolons and spaces', 'SELECT 1 LIMIT 5 ;\n ; \n', 'SELECT 1'],
    ['a line comment after the LIMIT', 'SELECT 1 LIMIT 5 -- first rows', 'SELECT 1'],
    ['a block comment after the LIMIT', 'SELECT 1 LIMIT 5 /* first rows */', 'SELECT 1'],
    ['a line break before the LIMIT', 'SELECT 1\nFROM t\nLIMIT 5', 'SELECT 1\nFROM t'],
    ['a comment before the LIMIT', 'SELECT 1 -- note\nLIMIT 5', 'SELECT 1 -- note'],
    [
      'a LIMIT in a subquery next to the trailing one',
      'SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t LIMIT 10',
      'SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t',
    ],
    ['a quoted identifier named like a keyword', 'SELECT "limit" FROM t LIMIT 3', 'SELECT "limit" FROM t'],
  ])('removes the trailing clauses of %s', (_, sql, expected) => {
    expect(removeTrailingLimitOffset(sql)).toEqual(removed(expected));
  });

  test.each([
    ['no LIMIT or OFFSET', 'SELECT trace_id FROM dial_usage_log'],
    ['a LIMIT in a subquery only', 'SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t'],
    ['an OFFSET in a subquery only', 'SELECT * FROM (SELECT 1 OFFSET 2) AS t'],
    ['a LIMIT in a string literal', "SELECT 'x LIMIT 5' FROM t"],
    ['a LIMIT in a quoted identifier', 'SELECT "LIMIT 5" FROM t'],
    ['a LIMIT in a line comment', 'SELECT 1 -- LIMIT 5'],
    ['a LIMIT in a block comment', 'SELECT 1 /* LIMIT 5 */'],
    ['a UNION with no LIMIT', 'SELECT 1 UNION ALL SELECT 2'],
    ['a CTE with no LIMIT', 'WITH x AS (SELECT 1) SELECT * FROM x'],
  ])('leaves a statement with %s unchanged', (_, sql) => {
    expect(removeTrailingLimitOffset(sql)).toEqual(UNCHANGED);
  });

  test.each([
    ['a UNION', 'SELECT trace_id FROM a UNION ALL SELECT trace_id FROM b LIMIT 5'],
    ['a CTE', 'WITH x AS (SELECT 1) SELECT * FROM x LIMIT 5'],
  ])('refuses a statement with %s and a LIMIT', (_, sql) => {
    expect(removeTrailingLimitOffset(sql)).toEqual(refused(SqlLimitRefusal.UnionOrWith));
  });

  test.each([
    ['a LIMIT that is not the last clause', 'SELECT 1 LIMIT 5 SETTINGS max_threads = 1'],
    ['an OFFSET before a LIMIT', 'SELECT 1 OFFSET 2 LIMIT 5'],
    ['a LIMIT before another clause', 'SELECT 1 LIMIT 5 FOR UPDATE'],
    ['a LIMIT with two numbers', 'SELECT 1 LIMIT 10, 5'],
    ['a LIMIT with an expression', 'SELECT 1 LIMIT 5 + 5'],
    ['a LIMIT with a decimal', 'SELECT 1 LIMIT 5.5'],
    ['a LIMIT with a parameter', 'SELECT 1 LIMIT {n:UInt32}'],
    ['a LIMIT with no number', 'SELECT 1 LIMIT'],
    ['a LIMIT in a subquery and a LIMIT with a name', 'SELECT * FROM (SELECT 1 LIMIT 5) AS t LIMIT n'],
    ['two LIMIT clauses', 'SELECT 1 LIMIT 5 LIMIT 6'],
    ['a FETCH clause after an OFFSET', 'SELECT 1 OFFSET 2 ROWS FETCH NEXT 3 ROWS ONLY'],
  ])('refuses %s', (_, sql) => {
    expect(removeTrailingLimitOffset(sql)).toEqual(refused(SqlLimitRefusal.NotTrailing));
  });

  test.each([
    ['an unterminated string', "SELECT 'a LIMIT 5"],
    ['an unclosed parenthesis', 'SELECT (1 LIMIT 5'],
  ])('refuses a statement with %s as unreadable', (_, sql) => {
    expect(removeTrailingLimitOffset(sql)).toEqual(refused(SqlLimitRefusal.Unreadable));
  });
});
