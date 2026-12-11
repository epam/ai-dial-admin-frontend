import { GridApi, IRowNode } from 'ag-grid-community';
import { describe, expect, test, vi } from 'vitest';

import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import { getDependencyColumns } from '../columns';

const makeDependency = (url: string): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: 'id',
  target: { url },
  access: [ResourceAccess.Read],
  required: false,
});

const isDuplicateHidden = (isLimitReached: boolean, dependency: ResourceDependency): boolean => {
  const columns = getDependencyColumns({
    t: ((key: string) => key) as never,
    isLimitReached,
    onEdit: vi.fn(),
    onDuplicate: vi.fn(),
    onRemove: vi.fn(),
  });
  const duplicate = columns.find((column) => column.colId === 'duplicate');
  const { item } = duplicate?.cellRendererParams as {
    item: { hidden: (api: GridApi, node: IRowNode) => boolean };
  };
  return item.hidden({} as GridApi, { data: dependency } as IRowNode);
};

describe('getDependencyColumns — Duplicate action', () => {
  test('is offered on an ordinary row', () => {
    expect(isDuplicateHidden(false, makeDependency('files/public/folder/'))).toBe(false);
  });

  test('is hidden on the star, a declaration holds one', () => {
    expect(isDuplicateHidden(false, makeDependency('*'))).toBe(true);
  });

  test('is hidden on every row at the limit', () => {
    expect(isDuplicateHidden(true, makeDependency('files/public/folder/'))).toBe(true);
  });
});
