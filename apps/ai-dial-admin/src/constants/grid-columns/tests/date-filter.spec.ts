import { AllCommunityModule, createGrid } from 'ag-grid-community';
import { waitFor } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { dateTimeColumn } from '@/src/constants/grid-columns/configs';
import { dateFilter } from '@/src/constants/grid-columns/filters';
import { GridFilterType } from '@/src/types/grid-filter';
import { getFileManagerDateColumn } from '@/src/components/Common/FileManager/date-columns';

describe('date filtering', () => {
  test('compares raw timestamps strictly against local midnight', async () => {
    const midnight = new Date(2026, 11, 17);
    const boundary = midnight.getTime();
    const rows = [
      { name: 'before', createdAt: boundary - 1 },
      { name: 'equal', createdAt: boundary },
      { name: 'after', createdAt: boundary + 1 },
      { name: 'numeric string', createdAt: String(boundary + 1) },
      { name: 'iso string', createdAt: new Date(boundary + 1).toISOString() },
      { name: 'missing', createdAt: null },
      { name: 'invalid', createdAt: 'invalid' },
    ];
    const container = document.createElement('div');
    document.body.appendChild(container);
    const api = createGrid(
      container,
      {
        theme: 'legacy',
        columnDefs: [{ field: 'createdAt', cellDataType: false, ...dateTimeColumn, ...dateFilter }],
        rowData: rows,
      },
      { modules: [AllCommunityModule] },
    );

    try {
      const filteredNames = () => {
        const names: string[] = [];
        api.forEachNodeAfterFilter((node) => {
          if (node.data) names.push(node.data.name);
        });
        return names;
      };

      await api.setColumnFilterModel('createdAt', {
        filterType: 'date',
        type: GridFilterType.GREATER_THAN,
        dateFrom: '2026-12-17 00:00:00',
      });
      api.onFilterChanged();
      expect(filteredNames()).toEqual(['after', 'numeric string', 'iso string']);

      await api.setColumnFilterModel('createdAt', {
        filterType: 'date',
        type: GridFilterType.LESS_THAN,
        dateFrom: '2026-12-17 00:00:00',
      });
      api.onFilterChanged();
      expect(filteredNames()).toEqual(['before']);
    } finally {
      api.destroy();
      container.remove();
    }
  });

  test('filters file-manager rows locally with the kit date column', async () => {
    const boundary = new Date(2026, 11, 17).getTime();
    const container = document.createElement('div');
    document.body.appendChild(container);
    const column = getFileManagerDateColumn('Updated time')(undefined, undefined);
    const api = createGrid(
      container,
      {
        theme: 'legacy',
        columnDefs: [{ ...column, cellDataType: false, cellRenderer: undefined }],
        popupParent: document.body,
        rowData: [
          { name: 'folder' },
          { name: 'earlier', updatedAt: boundary - 1 },
          { name: 'later', updatedAt: boundary + 1 },
        ],
      },
      { modules: [AllCommunityModule] },
    );

    try {
      api.showColumnFilter('updatedAt');
      await waitFor(() => {
        expect(document.body.querySelector('.ag-filter-wrapper input[type="date"]')).not.toBeNull();
      });

      await api.setColumnFilterModel('updatedAt', {
        filterType: 'date',
        type: GridFilterType.GREATER_THAN,
        dateFrom: '2026-12-17 00:00:00',
      });
      api.onFilterChanged();
      const names: string[] = [];
      api.forEachNodeAfterFilter((node) => {
        if (node.data) names.push(node.data.name);
      });
      expect(names).toEqual(['later']);
    } finally {
      api.destroy();
      container.remove();
    }
  });
});
