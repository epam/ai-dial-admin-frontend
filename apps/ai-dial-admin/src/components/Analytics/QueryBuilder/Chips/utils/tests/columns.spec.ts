import { describe, expect, test } from 'vitest';

import { inSchemaOrder } from '@/src/components/Analytics/QueryBuilder/Chips/utils/columns';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

const FIELDS: AnalyticsEntityField[] = [
  { name: 'a', type: AnalyticsFieldType.String, source: 'a' },
  { name: 'b', type: AnalyticsFieldType.String, source: 'b' },
  { name: 'c', type: AnalyticsFieldType.Integer, source: 'c' },
];

describe('inSchemaOrder', () => {
  test('orders the selected columns as the schema declares them', () => {
    expect(inSchemaOrder(['c', 'a'], FIELDS)).toEqual(['a', 'c']);
  });

  test('drops a selected name the schema does not have', () => {
    expect(inSchemaOrder(['gone', 'b'], FIELDS)).toEqual(['b']);
  });

  test('returns an empty list for an empty selection or an empty schema', () => {
    expect(inSchemaOrder([], FIELDS)).toEqual([]);
    expect(inSchemaOrder(['a'], [])).toEqual([]);
  });
});
