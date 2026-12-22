import { describe, expect, test } from 'vitest';

import { groupColumnsByTag, selectedCount, toggledColumns } from '@/src/components/Analytics/Common/ColumnPicker/utils';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

const field = (name: string, tag?: string): AnalyticsEntityField => ({
  name,
  type: AnalyticsFieldType.String,
  source: name,
  tag,
});

describe('groupColumnsByTag', () => {
  const fields = [field('chat_id', 'identity'), field('cost', 'cost'), field('raw'), field('trace_id', 'identity')];

  test('groups by tag in first-seen order and lists untagged columns apart', () => {
    const tree = groupColumnsByTag(fields);

    expect(tree.groups.map((group) => group.tag)).toEqual(['identity', 'cost']);
    expect(tree.groups[0].fields.map((entry) => entry.name)).toEqual(['chat_id', 'trace_id']);
    expect(tree.untagged.map((entry) => entry.name)).toEqual(['raw']);
  });

  test('follows the table tag order and appends tags it does not name', () => {
    const tree = groupColumnsByTag([...fields, field('model', 'deployment')], ['cost', 'missing', 'identity']);

    expect(tree.groups.map((group) => group.tag)).toEqual(['cost', 'identity', 'deployment']);
  });

  test('returns an empty tree for no columns', () => {
    expect(groupColumnsByTag([])).toEqual({ groups: [], untagged: [] });
  });
});

const FIELDS: AnalyticsEntityField[] = [field('a'), field('b'), { ...field('c'), type: AnalyticsFieldType.Integer }];

describe('toggledColumns', () => {
  test('adds the given columns after the ones already selected', () => {
    expect(toggledColumns(['a'], ['b', 'c'], true)).toEqual(['a', 'b', 'c']);
  });

  test('does not duplicate a column that is already selected', () => {
    expect(toggledColumns(['a', 'b'], ['b', 'c'], true)).toEqual(['a', 'b', 'c']);
  });

  test('removes the given columns', () => {
    expect(toggledColumns(['a', 'b', 'c'], ['b', 'c'], false)).toEqual(['a']);
  });

  test('leaves the selection unchanged when removing a column that is not selected', () => {
    expect(toggledColumns(['a'], ['c'], false)).toEqual(['a']);
  });

  test('leaves the selection unchanged for an empty set of columns', () => {
    expect(toggledColumns(['a', 'b'], [], true)).toEqual(['a', 'b']);
    expect(toggledColumns(['a', 'b'], [], false)).toEqual(['a', 'b']);
  });

  test('selects into an empty selection', () => {
    expect(toggledColumns([], ['a'], true)).toEqual(['a']);
    expect(toggledColumns([], ['a'], false)).toEqual([]);
  });
});

describe('selectedCount', () => {
  test('counts the selected columns that exist in the schema', () => {
    expect(selectedCount(['c', 'a'], FIELDS)).toBe(2);
  });

  test('ignores a selected name the schema does not have', () => {
    expect(selectedCount(['a', 'gone'], FIELDS)).toBe(1);
  });

  test('counts nothing for an empty selection or an empty schema', () => {
    expect(selectedCount([], FIELDS)).toBe(0);
    expect(selectedCount(['a'], [])).toBe(0);
  });
});
