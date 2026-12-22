'use client';

import { FC } from 'react';

import { Input, Select } from '@epam/ai-dial-ui-kit';

import InputPopup from '@/src/components/Common/InputPopup/InputPopup';
import { ELEMENT_TYPE_OPTIONS } from '@/src/constants/analytics/tables';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { ColumnRow } from '@/src/models/analytics/tables-ui';

interface Props {
  row: ColumnRow;
  error?: string;
  onChange: (patch: Partial<ColumnRow>) => void;
  onOpenValues: () => void;
}

const ColumnValueCell: FC<Props> = ({ row, error, onChange, onOpenValues }) => {
  const t = useI18n();
  const label = t(AnalyticsTablesI18nKey.ValueColumn);

  if (row.type === AnalyticsFieldType.Array) {
    return (
      <Select
        id={`col-element-type-${row.id}`}
        ariaLabel={label}
        options={ELEMENT_TYPE_OPTIONS}
        value={row.element_type}
        error={error}
        invalid={Boolean(error)}
        onChange={(v) => onChange({ element_type: v as AnalyticsFieldType })}
      />
    );
  }

  if (row.type === AnalyticsFieldType.Enum) {
    const [first, ...others] = row.enum_values;
    const summary =
      others.length > 0 ? t(AnalyticsTablesI18nKey.EnumValuesSummary, { first, count: others.length }) : (first ?? '');

    return (
      <InputPopup
        open={false}
        required
        elementId={`col-enum-values-${row.id}`}
        selectedValue={summary}
        placeholder={t(AnalyticsTablesI18nKey.SetValues)}
        inputAriaLabel={label}
        openAriaLabel={t(AnalyticsTablesI18nKey.EnumValuesOpen)}
        errorText={error}
        invalid={Boolean(error)}
        onOpen={onOpenValues}
      >
        {null}
      </InputPopup>
    );
  }

  return (
    <Input
      id={`col-value-${row.id}`}
      aria-label={label}
      disabled
      value={t(AnalyticsTablesI18nKey.ValueNotApplicable)}
    />
  );
};

export default ColumnValueCell;
