import { GridFilter } from '@/src/models/grid-filter';
import { FilterDto } from '@/src/models/request';
import { GridFilterType } from '@/src/types/grid-filter';
import { FilterOperatorDto } from '@/src/types/request';
import { describe, expect, test } from 'vitest';
import { getRequestFilters, getRequestFiltersStr } from '../get-request-filters';

describe('getRequestFilters', () => {
  test.each([
    [GridFilterType.GREATER_THAN, FilterOperatorDto.GREATER_THAN],
    [GridFilterType.LESS_THAN, FilterOperatorDto.LESS_THAN],
  ])('maps a date %s to a strict comparison at local midnight', (type, operator) => {
    expect(
      getRequestFilters({
        createdAt: { filterType: 'date', type, filter: '', dateFrom: '2026-12-17 00:00:00' },
      }),
    ).toEqual([{ column: 'createdAt', operator, value: new Date(2026, 11, 17).getTime() }]);
  });

  test('converts grid filters to request filters correctly', () => {
    const gridFilters: Record<string, GridFilter> = {
      name: { filterType: 'text', type: GridFilterType.CONTAINS, filter: 'John' },
      surname: { filterType: 'text', type: GridFilterType.NOT_CONTAINS, filter: 'Smith' },
      age: { filterType: 'text', type: GridFilterType.EQUALS, filter: '30' },
      children: { filterType: 'text', type: GridFilterType.NOT_EQUAL, filter: '2' },
    };

    const expected: FilterDto[] = [
      { column: 'name', value: 'John', operator: FilterOperatorDto.CONTAINS },
      { column: 'surname', value: 'Smith', operator: FilterOperatorDto.NOT_CONTAINS },
      { column: 'age', value: '30', operator: FilterOperatorDto.EQUALS },
      { column: 'children', value: '2', operator: FilterOperatorDto.NOT_EQUAL },
    ];

    expect(getRequestFilters(gridFilters)).toEqual(expected);
  });

  test('maps INCLUDES to a comma-joined value match', () => {
    const gridFilters: Record<string, GridFilter> = {
      status: { filterType: 'in', type: GridFilterType.INCLUDES, filter: 'FAILED,CANCELLED' },
    };

    const expected: FilterDto[] = [
      { column: 'status', value: 'FAILED,CANCELLED', operator: FilterOperatorDto.INCLUDES },
    ];

    expect(getRequestFilters(gridFilters)).toEqual(expected);
  });

  test('ignores filters with unknown types', () => {
    const gridFilters: Record<string, GridFilter> = {
      name: { filterType: 'text', type: 'invalid' as GridFilterType, filter: 'test' },
      age: { filterType: 'text', type: GridFilterType.EQUALS, filter: '25' },
    };

    const expected: FilterDto[] = [{ column: 'age', value: '25', operator: FilterOperatorDto.EQUALS }];

    expect(getRequestFilters(gridFilters)).toEqual(expected);
  });

  test('returns empty array for empty input', () => {
    expect(getRequestFilters({})).toEqual([]);
  });
});

describe('getRequestFiltersStr', () => {
  test('converts a single filter to query string', () => {
    const filters: FilterDto[] = [{ column: 'name', value: 'John', operator: FilterOperatorDto.CONTAINS }];

    expect(getRequestFiltersStr(filters)).toBe('filter=name:co:John');
  });

  test('converts multiple filters to query string with & separator', () => {
    const filters: FilterDto[] = [
      { column: 'name', value: 'John', operator: FilterOperatorDto.CONTAINS },
      { column: 'age', value: '30', operator: FilterOperatorDto.EQUALS },
      { column: 'city', value: 'New York', operator: FilterOperatorDto.CONTAINS },
    ];

    expect(getRequestFiltersStr(filters)).toBe('filter=name:co:John&filter=age:eq:30&filter=city:co:New%20York');
  });

  test('properly encodes special characters in filter values', () => {
    const filters: FilterDto[] = [
      { column: 'query', value: 'test & query=value', operator: FilterOperatorDto.CONTAINS },
      { column: 'email', value: 'user@example.com', operator: FilterOperatorDto.EQUALS },
    ];

    expect(getRequestFiltersStr(filters)).toBe(
      'filter=query:co:test%20%26%20query%3Dvalue&filter=email:eq:user%40example.com',
    );
  });

  test('returns empty string for empty filters array', () => {
    expect(getRequestFiltersStr([])).toBe('');
  });
});
