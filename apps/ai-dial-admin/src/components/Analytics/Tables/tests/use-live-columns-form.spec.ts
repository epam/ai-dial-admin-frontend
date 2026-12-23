import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ColumnPanelMode } from '@/src/components/Analytics/Tables/models';
import { useLiveColumnsForm } from '@/src/components/Analytics/Tables/use-live-columns-form';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';
import { ColumnEditValues } from '@/src/models/analytics/tables-ui';

const column = (name: string, extra: Partial<AnalyticsTableColumn> = {}): AnalyticsTableColumn => ({
  source_name: name,
  name,
  type: AnalyticsFieldType.String,
  ...extra,
});

const values = (patch: Partial<ColumnEditValues> = {}): ColumnEditValues => ({
  name: 'a',
  display_name: '',
  tag: '',
  description: '',
  sensitive: false,
  ...patch,
});

const STORED = [column('a'), column('b', { tag: 'old' })];

const renderLive = () => renderHook(() => useLiveColumnsForm(STORED));

describe('useLiveColumnsForm', () => {
  test('starts unchanged and shows the stored columns', () => {
    const { result } = renderLive();

    expect(result.current.columns).toEqual(STORED);
    expect(result.current.patch).toBeNull();
    expect(result.current.isChanged).toBe(false);
    expect(result.current.panel).toBeNull();
  });

  test('an added column appears after the last one and makes the copy changed', () => {
    const { result } = renderLive();

    act(() => result.current.addColumn(column('fresh')));

    expect(result.current.columns.map((c) => c.name)).toEqual(['a', 'b', 'fresh']);
    expect(result.current.patch).toEqual({ add: [column('fresh')] });
    expect(result.current.isChanged).toBe(true);
  });

  test('an edit changes the column and sends the changed field only', () => {
    const { result } = renderLive();

    act(() => result.current.editColumn('a', values({ display_name: 'A' })));

    expect(result.current.columns[0].display_name).toBe('A');
    expect(result.current.patch).toEqual({ update: [{ name: 'a', display_name: 'A' }] });
  });

  test('restoring an edited value leaves the copy unchanged', () => {
    const { result } = renderLive();

    act(() => result.current.editColumn('a', values({ description: 'text' })));
    act(() => result.current.editColumn('a', values()));

    expect(result.current.isChanged).toBe(false);
  });

  test('deleting a stored column hides it and drops it by name', () => {
    const { result } = renderLive();

    act(() => result.current.deleteColumn('b'));

    expect(result.current.columns.map((c) => c.name)).toEqual(['a']);
    expect(result.current.patch).toEqual({ drop: ['b'] });
  });

  test('deleting an added column removes it as if it was never added', () => {
    const { result } = renderLive();

    act(() => result.current.addColumn(column('fresh')));
    act(() => result.current.deleteColumn('fresh'));

    expect(result.current.columns.map((c) => c.name)).toEqual(['a', 'b']);
    expect(result.current.isChanged).toBe(false);
  });

  test('a deleted stored column keeps its names reserved', () => {
    const { result } = renderLive();

    act(() => result.current.deleteColumn('a'));

    expect(result.current.getTakenNames()).toEqual({ sourceNames: ['a', 'b'], names: ['a', 'b'] });
    expect(result.current.getTakenNames('b')).toEqual({ sourceNames: ['a'], names: ['a'] });
  });

  test('renaming an added column keeps its physical name equal to the new name', () => {
    const { result } = renderLive();

    act(() => result.current.addColumn(column('fresh')));
    act(() => result.current.editColumn('fresh', values({ name: 'renamed' })));

    expect(result.current.columns[2]).toMatchObject({ source_name: 'renamed', name: 'renamed' });
    expect(result.current.patch).toEqual({ add: [expect.objectContaining({ source_name: 'renamed' })] });
  });

  test('reset restores the stored columns and closes the panel', () => {
    const { result } = renderLive();

    act(() => result.current.deleteColumn('a'));
    act(() => result.current.openAddPanel());
    act(() => result.current.reset());

    expect(result.current.columns).toEqual(STORED);
    expect(result.current.panel).toBeNull();
  });

  test('panel actions open and close the panel', () => {
    const { result } = renderLive();

    act(() => result.current.openDetailsPanel('b'));
    expect(result.current.panel).toEqual({ mode: ColumnPanelMode.Details, id: 'b' });

    act(() => result.current.openAddPanel());
    expect(result.current.panel).toEqual({ mode: ColumnPanelMode.Add });

    act(() => result.current.closePanel());
    expect(result.current.panel).toBeNull();
  });

  test('add, apply and delete close the open panel', () => {
    const { result } = renderLive();

    act(() => result.current.openAddPanel());
    act(() => result.current.addColumn(column('fresh')));
    expect(result.current.panel).toBeNull();

    act(() => result.current.openDetailsPanel('a'));
    act(() => result.current.editColumn('a', values({ tag: 't' })));
    expect(result.current.panel).toBeNull();

    act(() => result.current.openDetailsPanel('a'));
    act(() => result.current.deleteColumn('a'));
    expect(result.current.panel).toBeNull();
  });

  test('reseeds from new stored columns and drops the working copy and panel', () => {
    const { result, rerender } = renderHook(({ stored }) => useLiveColumnsForm(stored), {
      initialProps: { stored: STORED },
    });

    act(() => result.current.deleteColumn('a'));
    act(() => result.current.openAddPanel());
    const reloaded = [column('a'), column('b'), column('c')];
    rerender({ stored: reloaded });

    expect(result.current.columns.map((c) => c.name)).toEqual(['a', 'b', 'c']);
    expect(result.current.isChanged).toBe(false);
    expect(result.current.panel).toBeNull();
  });

  test('a table with no columns starts empty', () => {
    const { result } = renderHook(() => useLiveColumnsForm(undefined));

    expect(result.current.columns).toEqual([]);
    expect(result.current.isChanged).toBe(false);
  });
});
