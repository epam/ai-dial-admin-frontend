import { describe, expect, test, vi } from 'vitest';

import {
  findFieldMatches,
  findNamedField,
  isRowFilterChippable,
  parseFilterJson,
  rowsCellKind,
  summarizeFilter,
} from '@/src/components/Analytics/Tables/access/row-limit';
import { RowsCellKind } from '@/src/components/Analytics/Tables/access/models';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import {
  CallerValueName,
  QueryExprType,
  QueryExpr,
  QueryFilterNode,
  QueryLogicalOperator,
  QueryOperator,
  QueryValueType,
} from '@/src/models/analytics/query';

const filter: QueryFilterNode = {
  op: QueryOperator.Eq,
  args: [
    { type: QueryExprType.Field, name: 'region' },
    { type: QueryExprType.Value, value_type: QueryValueType.String, value: 'EU' },
  ],
};

describe('parseFilterJson', () => {
  test('reads a filter object with an operator and arguments', () => {
    expect(parseFilterJson(JSON.stringify(filter))).toEqual(filter);
  });

  test.each([
    ['empty text', ''],
    ['text that is not JSON', '{op:'],
    ['a JSON array', '[]'],
    ['JSON null', 'null'],
    ['a number', '3'],
    ['an object without an operator', '{"args":[]}'],
    ['an object without arguments', '{"op":"eq"}'],
    ['an object whose arguments are not a list', '{"op":"eq","args":{}}'],
  ])('rejects %s', (_label, text) => {
    expect(parseFilterJson(text)).toBeNull();
  });
});

describe('findNamedField', () => {
  test('finds the field of the filter that the message names', () => {
    expect(findNamedField('region is not a column of this table', filter)).toBe('region');
  });

  test('ignores words that are not fields of the filter', () => {
    expect(findNamedField('the filter is not valid', filter)).toBeNull();
  });

  test('finds a dotted field name', () => {
    const dotted: QueryFilterNode = {
      op: QueryOperator.Eq,
      args: [{ type: QueryExprType.Field, name: 'enrich.score' }],
    };

    expect(findNamedField('enrich.score is not stored', dotted)).toBe('enrich.score');
  });

  test('finds nothing without a message or without a filter', () => {
    expect(findNamedField(undefined, filter)).toBeNull();
    expect(findNamedField('region is not a column', null)).toBeNull();
  });
});

describe('findFieldMatches', () => {
  test('asks the model for the lines that name the field and returns their ranges', () => {
    const range = { startLineNumber: 3, startColumn: 1, endLineNumber: 3, endColumn: 20 };
    const model = { findMatches: vi.fn(() => [{ range }]) };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(findFieldMatches(model as any, 'region')).toEqual([range]);
    expect(model.findMatches).toHaveBeenCalledWith('"name"\\s*:\\s*"region"', false, true, false, null, false);
  });

  test('escapes the pattern characters of a dotted field name', () => {
    const model = { findMatches: vi.fn(() => []) };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findFieldMatches(model as any, 'enrich.score');

    expect(model.findMatches).toHaveBeenCalledWith('"name"\\s*:\\s*"enrich\\.score"', false, true, false, null, false);
  });
});

const field = (name: string): QueryExpr => ({ type: QueryExprType.Field, name });
const value = (text: string | null, value_type = QueryValueType.String) => ({
  type: QueryExprType.Value as const,
  value_type,
  value: text,
});
const param: QueryExpr = { type: QueryExprType.Param, name: CallerValueName.Project };
const eq = (name: string, text: string): QueryFilterNode => ({
  op: QueryOperator.Eq,
  args: [field(name), value(text)],
});
const inList = (...items: string[]): QueryFilterNode => ({
  op: QueryOperator.In,
  args: [field('region'), { type: QueryExprType.Array, items: items.map((item) => value(item)) }],
});
const isNull: QueryFilterNode = { op: QueryOperator.Eq, args: [field('region'), value(null, QueryValueType.Null)] };
const group = (op: QueryLogicalOperator, ...args: QueryFilterNode[]): QueryFilterNode => ({ op, args });
const { And, Or, Not } = QueryLogicalOperator;

describe('isRowFilterChippable', () => {
  test.each<[string, QueryFilterNode]>([
    ['a bare condition', eq('region', 'EU')],
    ['a condition wrapped in a group', group(And, eq('region', 'EU'))],
    ['conditions joined by and', group(And, eq('a', '1'), eq('b', '2'))],
    ['conditions joined by or', group(Or, eq('a', '1'), eq('b', '2'))],
    ['a negated condition', group(Not, eq('a', '1'))],
    ['negated conditions', group(Not, group(And, eq('a', '1'), eq('b', '2')))],
    ['a list', inList('EU', 'US')],
    ['an is-empty check', isNull],
    ['a caller value on the right', { op: QueryOperator.Eq, args: [field('a'), param] }],
    ['a caller value on the left', { op: QueryOperator.Ne, args: [param, field('a')] }],
  ])('holds %s', (_name, node) => {
    expect(isRowFilterChippable(node)).toBe(true);
  });

  test.each<[string, QueryFilterNode]>([
    ['a nested group', group(And, eq('a', '1'), group(Or, eq('b', '2'), eq('c', '3')))],
    ['a negated or', group(Not, group(Or, eq('a', '1'), eq('b', '2')))],
    ['a comma inside a list item', inList('EU, west', 'US')],
    ['a list item with outer blanks', inList(' EU', 'US')],
    ['a case-sensitive contains', { op: QueryOperator.Co, args: [field('a'), value('x')] }],
    [
      'a function call',
      { op: QueryOperator.Ge, args: [field('t'), { type: QueryExprType.Fn, name: 'now', args: [] }] },
    ],
    ['a blank literal', eq('region', '')],
    ['an empty group', group(And)],
    ['a caller value under another operator', { op: QueryOperator.Lt, args: [field('a'), param] }],
  ])('refuses %s', (_name, node) => {
    expect(isRowFilterChippable(node)).toBe(false);
  });

  test('refuses arguments that are not operands instead of failing', () => {
    expect(isRowFilterChippable({ op: 'eq', args: [null, 3] } as unknown as QueryFilterNode)).toBe(false);
    expect(isRowFilterChippable({ op: 'and', args: [null] } as unknown as QueryFilterNode)).toBe(false);
  });
});

describe('rowsCellKind', () => {
  test.each<[RowsCellKind, QueryFilterNode | undefined]>([
    [RowsCellKind.All, undefined],
    [RowsCellKind.Condition, eq('a', '1')],
    [RowsCellKind.Conditions, group(Or, eq('a', '1'), eq('b', '2'))],
    [RowsCellKind.Custom, group(Not, eq('a', '1'))],
    [RowsCellKind.Custom, group(And, eq('a', '1'), group(Or, eq('b', '2'), eq('c', '3')))],
  ])('is %s', (kind, node) => {
    expect(rowsCellKind(node)).toBe(kind);
  });
});

describe('summarizeFilter', () => {
  const t = (key: string) => key.split('.')[1];
  const summary = (node: QueryFilterNode) => summarizeFilter(node, [], t);

  test.each<[string, QueryFilterNode, string]>([
    ['a comparison', eq('a', 'X'), "a operatoreq 'X'"],
    ['a list', inList('A', 'B'), "region operatorin 'A', 'B'"],
    ['an is-empty check', isNull, 'region operatorisempty'],
    ['a group', group(And, eq('a', '1'), eq('b', '2')), "a operatoreq '1' and b operatoreq '2'"],
    [
      'a nested group',
      group(And, eq('a', '1'), group(Or, eq('b', '2'), eq('c', '3'))),
      "a operatoreq '1' and (b operatoreq '2' or c operatoreq '3')",
    ],
    ['a negation', group(Not, eq('a', '1')), "not a operatoreq '1'"],
    [
      'a function call',
      { op: QueryOperator.Ge, args: [field('t'), { type: QueryExprType.Fn, name: 'now', args: [] }] },
      't operatorge now()',
    ],
    ['a caller value', { op: QueryOperator.Eq, args: [field('a'), param] }, 'a operatoreq caller.project'],
    ['a caller value on the left', { op: QueryOperator.Eq, args: [param, field('a')] }, 'a operatoreq caller.project'],
  ])('reads %s', (_name, node, expected) => {
    expect(summary(node)).toBe(expected);
  });

  test('uses the display name of a column', () => {
    const fields = [{ name: 'a', display_name: 'Project', source: 'events', type: AnalyticsFieldType.String }];

    expect(summarizeFilter(eq('a', '1'), fields, t)).toBe("Project operatoreq '1'");
  });
});
