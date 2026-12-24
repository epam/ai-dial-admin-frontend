import { describe, expect, test } from 'vitest';

import { FilterChipOperator } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import { createPredicate } from '@/src/components/Analytics/QueryBuilder/utils/state';
import { OperandType, RowConditionValues } from '@/src/components/Analytics/Tables/access/models';
import {
  createCondition,
  isCallerValueOffered,
  isConditionComplete,
  toCondition,
  toConditionPredicate,
  withConditionField,
  withConditionOperator,
  withOperandType,
} from '@/src/components/Analytics/Tables/access/row-condition';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';
import { CallerValueName } from '@/src/models/analytics/query';
import { FilterOperandKind } from '@/src/models/analytics/query-builder';

const FIELDS: AnalyticsEntityField[] = [
  { name: 'region', source: 'events', type: AnalyticsFieldType.String },
  { name: 'cost', source: 'events', type: AnalyticsFieldType.Decimal },
];

const callerCondition = (): RowConditionValues => ({
  ...createCondition(),
  field: 'region',
  operandType: OperandType.CallerValue,
  callerValue: CallerValueName.Project,
});

describe('isCallerValueOffered', () => {
  test.each([
    ['region', FilterChipOperator.Equals, true],
    ['region', FilterChipOperator.NotEquals, true],
    ['region', FilterChipOperator.Contains, false],
    ['cost', FilterChipOperator.Equals, false],
    ['', FilterChipOperator.Equals, false],
  ])('for column "%s" with %s is %s', (field, operator, expected) => {
    expect(isCallerValueOffered({ ...createCondition(), field, operator }, FIELDS)).toBe(expected);
  });
});

describe('caller value rules', () => {
  test('returns to an empty value when the operator or the column stops allowing it', () => {
    const empty = { operandType: OperandType.Value, callerValue: '', value: '', values: [] };

    expect(withConditionOperator(callerCondition(), FilterChipOperator.Contains, FIELDS)).toMatchObject(empty);
    expect(withConditionField(callerCondition(), 'cost', FIELDS)).toMatchObject(empty);
  });

  test('stays while the operator still allows it', () => {
    expect(withConditionOperator(callerCondition(), FilterChipOperator.NotEquals, FIELDS)).toMatchObject({
      operandType: OperandType.CallerValue,
      callerValue: CallerValueName.Project,
    });
  });

  test('drops the entered value when the type changes', () => {
    const typed = { ...createCondition(), field: 'region', value: 'EU' };

    expect(withOperandType(typed, OperandType.CallerValue)).toMatchObject({ value: '', callerValue: '' });
  });

  test('is complete only with a column and a picked caller value', () => {
    expect(isConditionComplete(callerCondition(), FIELDS)).toBe(true);
    expect(isConditionComplete({ ...callerCondition(), callerValue: '' }, FIELDS)).toBe(false);
    expect(isConditionComplete({ ...callerCondition(), field: '' }, FIELDS)).toBe(false);
  });
});

describe('toConditionPredicate', () => {
  test('round-trips a caller value', () => {
    const predicate = toConditionPredicate(callerCondition(), FIELDS);

    expect(predicate).toMatchObject({ rightKind: FilterOperandKind.Param, rightParam: CallerValueName.Project });
    expect(toCondition(predicate)).toEqual(callerCondition());
  });

  test('keeps the id of the edited condition', () => {
    const edited = { ...createPredicate(AnalyticsFieldType.String), field: 'region', value: 'EU' };

    expect(toConditionPredicate({ ...toCondition(edited), value: 'US' }, FIELDS, edited)).toMatchObject({
      id: edited.id,
      field: 'region',
      value: 'US',
    });
  });
});
