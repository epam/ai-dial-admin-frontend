import { IDateFilterParams } from 'ag-grid-community';
import { describe, expect, test } from 'vitest';

import { getValueClassColumn } from '@/src/components/Analytics/QueryBuilder/Result/result-column-format';
import { dateFilter } from '@/src/constants/grid-columns/filters';
import {
  CONTAINER_EVENTS,
  DATASETS_COLUMN,
  KEYS_COLUMNS,
  MODELS_COLUMNS,
  PUBLICATION_COLUMNS,
  RUNS_COLUMN,
  TEST_SUITES_COLUMN,
} from '@/src/constants/grid-columns/grid-columns';
import { getFlatAssetColumns } from '@/src/components/Assets/FlatAssetGrid/columns';
import { ResultValueClass } from '@/src/models/analytics/query-builder';
import { AssetSource } from '@/src/models/dial/asset-source';
import { GridFilterType } from '@/src/types/grid-filter';
import { ApplicationRoute } from '@/src/types/routes';

describe('dateFilter', () => {
  test('offers only strict after and before with a date menu', () => {
    expect(dateFilter.filter).toBe('agDateColumnFilter');
    expect(dateFilter.floatingFilter).toBe(false);
    expect((dateFilter.filterParams as IDateFilterParams).filterOptions).toEqual([
      GridFilterType.GREATER_THAN,
      GridFilterType.LESS_THAN,
    ]);
  });

  test('uses the same options for Analytics date results', () => {
    expect(getValueClassColumn(ResultValueClass.DateTime).filterParams).toEqual(dateFilter.filterParams);
  });

  test.each([
    [TEST_SUITES_COLUMN, 'createdAt'],
    [TEST_SUITES_COLUMN, 'updatedAt'],
    [DATASETS_COLUMN, 'createdAt'],
    [RUNS_COLUMN, 'startedAt'],
  ])('uses the shared date filter for Evaluation column %s', (columns, field) => {
    const column = columns.find((item) => item.field === field);
    expect(column?.filterParams).toEqual(dateFilter.filterParams);
  });

  test('keeps explicitly disabled model date filters disabled', () => {
    const columns = MODELS_COLUMNS((key) => key);
    expect(columns.find((item) => item.field === 'createdAt')?.filter).toBe(false);
    expect(columns.find((item) => item.field === 'updatedAt')?.filter).toBe(false);
  });

  test('configures other filterable date columns without enabling disabled key dates', () => {
    const keys = KEYS_COLUMNS((key) => key);
    expect(keys.find((item) => item.field === 'createdAt')?.filter).toBe(false);
    expect(keys.find((item) => item.field === 'updatedAt')?.filter).toBe(false);
    for (const field of ['keyGeneratedAt', 'expiresAt']) {
      expect(keys.find((item) => item.field === field)?.filterParams).toEqual(dateFilter.filterParams);
    }
    expect(PUBLICATION_COLUMNS.find((item) => item.field === 'createdAt')?.filterParams).toEqual(
      dateFilter.filterParams,
    );
    expect(CONTAINER_EVENTS((key) => key).find((item) => item.field === 'firstTimestamp')?.filterParams).toEqual(
      dateFilter.filterParams,
    );
  });

  test('configures flat asset dates without adding dates to config-file listings', () => {
    const getColumns = (source: AssetSource.Platform | AssetSource.ConfigFile) =>
      getFlatAssetColumns(ApplicationRoute.PlatformModels, source, () => undefined, {
        name: 'Name',
        costObject: 'Cost',
      });
    const columns = getColumns(AssetSource.Platform);
    for (const field of ['createdAt', 'updatedAt']) {
      expect(columns.find((item) => item.field === field)?.filterParams).toEqual(dateFilter.filterParams);
    }
    expect(getColumns(AssetSource.ConfigFile).map((item) => item.field)).toEqual(['name']);
  });
});
