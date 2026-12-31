'use client';

import { FC, useId, useMemo } from 'react';

import { Input, Select } from '@epam/ai-dial-ui-kit';

import { FILTER_OPERATOR_I18N } from '@/src/components/Analytics/QueryBuilder/Chips/constants';
import { FilterChipOperator, FilterValueKind } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import {
  filterOperatorChoices,
  filterValueKind,
  splitListValue,
} from '@/src/components/Analytics/QueryBuilder/Chips/utils/filter';
import { toSelectOptions, valuesToSelectOptions } from '@/src/components/Analytics/QueryBuilder/Chips/utils/options';
import { comparableFieldOptions, fieldsToOptions } from '@/src/components/Analytics/QueryBuilder/utils/fields';
import { OperandType, RowConditionValues } from '@/src/components/Analytics/Tables/access/models';
import {
  isCallerValueOffered,
  withConditionField,
  withConditionOperator,
  withOperandType,
} from '@/src/components/Analytics/Tables/access/row-condition';
import {
  AnalyticsTableAccessI18nKey,
  BasicI18nKey,
  QueryBuilderI18nKey,
  QueryChipsI18nKey,
} from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import { CallerValueName } from '@/src/models/analytics/query';

interface Props {
  values: RowConditionValues;
  fields: AnalyticsEntityField[];
  onChange: (values: RowConditionValues) => void;
}

const RowConditionForm: FC<Props> = ({ values, fields, onChange }) => {
  const t = useI18n();
  const id = useId();

  const field = fields.find((entry) => entry.name === values.field);
  const isCallerValue = values.operandType === OperandType.CallerValue;
  const kind = isCallerValue ? null : filterValueKind(values.operator, field?.type);
  const valueLabel = { label: t(QueryChipsI18nKey.Value) };

  const columnOptions = useMemo(
    () => toSelectOptions(comparableFieldOptions(fieldsToOptions(fields), [values.field])),
    [fields, values.field],
  );
  const operatorOptions = filterOperatorChoices(field?.type).map((operator) => ({
    value: operator,
    label: t(FILTER_OPERATOR_I18N[operator]).toLowerCase(),
  }));
  const booleanOptions = [
    { value: 'true', label: t(QueryChipsI18nKey.ValueTrue) },
    { value: 'false', label: t(QueryChipsI18nKey.ValueFalse) },
  ];
  const callerValueOptions = [
    {
      value: CallerValueName.UserHash,
      label: t(AnalyticsTableAccessI18nKey.CallerUserHash),
      description: t(AnalyticsTableAccessI18nKey.CallerUserHashHint),
    },
    {
      value: CallerValueName.Project,
      label: t(AnalyticsTableAccessI18nKey.CallerProject),
      description: t(AnalyticsTableAccessI18nKey.CallerProjectHint),
    },
  ];
  const singleValueOptions =
    kind === FilterValueKind.Enum ? valuesToSelectOptions(field?.enum_values ?? []) : booleanOptions;

  return (
    <>
      <Select
        id={`${id}-column`}
        searchable
        searchPlaceholder={t(BasicI18nKey.Search)}
        labelProps={{ label: t(QueryChipsI18nKey.Column) }}
        options={columnOptions}
        value={values.field}
        onChange={(value) => onChange(withConditionField(values, value as string, fields))}
      />
      <Select
        id={`${id}-operator`}
        labelProps={{ label: t(QueryBuilderI18nKey.Operator) }}
        options={operatorOptions}
        value={values.operator}
        onChange={(value) => onChange(withConditionOperator(values, value as FilterChipOperator, fields))}
      />
      {isCallerValueOffered(values, fields) && (
        <Select
          id={`${id}-type`}
          labelProps={{ label: t(AnalyticsTableAccessI18nKey.OperandType) }}
          options={[
            { value: OperandType.Value, label: t(AnalyticsTableAccessI18nKey.OperandValue) },
            { value: OperandType.CallerValue, label: t(AnalyticsTableAccessI18nKey.OperandCallerValue) },
          ]}
          value={values.operandType}
          onChange={(value) => onChange(withOperandType(values, value as OperandType))}
        />
      )}
      {isCallerValue && (
        <Select
          id={`${id}-value`}
          labelProps={valueLabel}
          placeholder={t(AnalyticsTableAccessI18nKey.CallerValuePlaceholder)}
          options={callerValueOptions}
          value={values.callerValue}
          onChange={(value) => onChange({ ...values, callerValue: value as string })}
        />
      )}
      {kind === FilterValueKind.Text && (
        <Input
          id={`${id}-value`}
          labelProps={valueLabel}
          value={values.value}
          onChange={(value) => onChange({ ...values, value: value ?? '' })}
        />
      )}
      {kind === FilterValueKind.TextList && (
        <Input
          id={`${id}-value`}
          labelProps={valueLabel}
          placeholder={t(QueryChipsI18nKey.ValueList)}
          value={values.value}
          onChange={(value) => onChange({ ...values, value: value ?? '', values: splitListValue(value ?? '') })}
        />
      )}
      {(kind === FilterValueKind.Enum || kind === FilterValueKind.Boolean) && (
        <Select
          id={`${id}-value`}
          labelProps={valueLabel}
          options={singleValueOptions}
          value={values.value}
          onChange={(value) => onChange({ ...values, value: value as string })}
        />
      )}
      {kind === FilterValueKind.EnumList && (
        <Select
          id={`${id}-value`}
          multiple
          labelProps={valueLabel}
          options={valuesToSelectOptions(field?.enum_values ?? [])}
          value={values.values}
          onChange={(value) => onChange({ ...values, values: value as string[] })}
        />
      )}
    </>
  );
};

export default RowConditionForm;
