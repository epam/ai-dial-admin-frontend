import { FilterChipOperator } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import {
  createFilterForm,
  isFilterFormValid,
  toFilterForm,
  toFilterPredicate,
  withFilterField,
  withFilterOperator,
} from '@/src/components/Analytics/QueryBuilder/Chips/utils/filter';
import { typeOf } from '@/src/components/Analytics/QueryBuilder/utils/fields';
import { OperandType, RowConditionValues } from '@/src/components/Analytics/Tables/access/models';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';
import { FilterOperandKind, FilterPredicateNode } from '@/src/models/analytics/query-builder';

const CALLER_VALUE_OPERATORS = [FilterChipOperator.Equals, FilterChipOperator.NotEquals];

export const isCallerValueOffered = (
  { field, operator }: RowConditionValues,
  fields: AnalyticsEntityField[],
): boolean => CALLER_VALUE_OPERATORS.includes(operator) && typeOf(fields, field) === AnalyticsFieldType.String;

export const createCondition = (): RowConditionValues => ({
  ...createFilterForm(),
  operandType: OperandType.Value,
  callerValue: '',
});

export const toCondition = (predicate: FilterPredicateNode): RowConditionValues => {
  const isCallerValue = predicate.rightKind === FilterOperandKind.Param;

  return {
    ...toFilterForm(predicate),
    operandType: isCallerValue ? OperandType.CallerValue : OperandType.Value,
    callerValue: (isCallerValue && predicate.rightParam) || '',
  };
};

const withinCallerValueRule = (next: RowConditionValues, fields: AnalyticsEntityField[]): RowConditionValues =>
  next.operandType === OperandType.CallerValue && !isCallerValueOffered(next, fields)
    ? { ...next, operandType: OperandType.Value, callerValue: '', value: '', values: [] }
    : next;

export const withConditionField = (
  values: RowConditionValues,
  field: string,
  fields: AnalyticsEntityField[],
): RowConditionValues => withinCallerValueRule({ ...values, ...withFilterField(values, field, fields) }, fields);

export const withConditionOperator = (
  values: RowConditionValues,
  operator: FilterChipOperator,
  fields: AnalyticsEntityField[],
): RowConditionValues => withinCallerValueRule({ ...values, ...withFilterOperator(values, operator, fields) }, fields);

export const withOperandType = (values: RowConditionValues, operandType: OperandType): RowConditionValues => ({
  ...values,
  operandType,
  callerValue: '',
  value: '',
  values: [],
});

export const isConditionComplete = (values: RowConditionValues, fields: AnalyticsEntityField[]): boolean =>
  values.operandType === OperandType.CallerValue
    ? !!values.field && !!values.callerValue
    : isFilterFormValid(values, fields);

export const toConditionPredicate = (
  values: RowConditionValues,
  fields: AnalyticsEntityField[],
  edited?: FilterPredicateNode,
): FilterPredicateNode => {
  const predicate = toFilterPredicate(values, fields, edited?.id);
  if (values.operandType === OperandType.CallerValue) {
    return { ...predicate, value: '', rightKind: FilterOperandKind.Param, rightParam: values.callerValue };
  }

  const isLiteralKept =
    edited?.field === values.field && !edited.isNull && edited.rightKind === FilterOperandKind.Literal;

  return isLiteralKept ? { ...predicate, valueType: edited.valueType } : predicate;
};
