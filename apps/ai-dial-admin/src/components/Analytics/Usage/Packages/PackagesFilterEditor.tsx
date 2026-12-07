'use client';

import { FC } from 'react';

import { CloseButton, Select } from '@epam/ai-dial-ui-kit';

import {
  FilterOption,
  PackagesFilterDraft,
  PackagesFilterField,
} from '@/src/components/Analytics/Usage/Packages/models';
import { AnalyticsPackagesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  draft: PackagesFilterDraft;
  fieldOptions: FilterOption[];
  valueOptions: FilterOption[];
  onChange: (draft: PackagesFilterDraft) => void;
  onClose: () => void;
}

const PackagesFilterEditor: FC<Props> = ({ draft, fieldOptions, valueOptions, onChange, onClose }) => {
  const t = useI18n();

  const onFieldChange = (field: string) => onChange({ field: field as PackagesFilterField, values: [] });
  const onValuesChange = (values: string[]) => onChange({ ...draft, values });

  return (
    <div className="flex items-center gap-3 rounded bg-control-neutral p-2">
      <div className="min-w-[140px]">
        <Select
          id="packages-filter-field"
          ariaLabel={t(AnalyticsPackagesI18nKey.FilterField)}
          value={draft.field}
          options={fieldOptions}
          disabled={fieldOptions.length < 2}
          onChange={(next) => onFieldChange(String(next))}
        />
      </div>
      <div className="min-w-[220px] max-w-[320px]">
        <Select
          id="packages-filter-values"
          ariaLabel={t(AnalyticsPackagesI18nKey.FilterValues)}
          value={draft.values}
          options={valueOptions}
          multiple
          listClassName="w-[320px]"
          placeholder={draft.values.length === 0 ? t(AnalyticsPackagesI18nKey.FilterValues) : undefined}
          onChange={(next) => onValuesChange(next as string[])}
        />
      </div>
      <CloseButton ariaLabel={t(ButtonsI18nKey.Close)} onClose={onClose} />
    </div>
  );
};

export default PackagesFilterEditor;
