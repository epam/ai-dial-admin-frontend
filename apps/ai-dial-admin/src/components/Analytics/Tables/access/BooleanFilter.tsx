'use client';

import { FC } from 'react';

import { Checkbox, OutlinedButton } from '@epam/ai-dial-ui-kit';
import { CustomFilterDisplayProps } from 'ag-grid-react';

import { RoleRow } from '@/src/components/Analytics/Tables/access/models';
import { BasicI18nKey, ButtonsI18nKey, QueryChipsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

type Props = CustomFilterDisplayProps<RoleRow, unknown, string[]>;

const OPTIONS = [
  { value: 'true', label: QueryChipsI18nKey.ValueTrue },
  { value: 'false', label: QueryChipsI18nKey.ValueFalse },
];

const BooleanFilter: FC<Props> = ({ model, onModelChange, colDef }) => {
  const t = useI18n();
  const selected = model ?? [];
  const areAllSelected = selected.length === OPTIONS.length;

  const onSelect = (next: string[]) => onModelChange(next.length ? next : null);

  const onToggle = (value: string, isSelected: boolean) =>
    onSelect(isSelected ? [...selected, value] : selected.filter((entry) => entry !== value));

  return (
    <div className="flex w-[205px] flex-col gap-2 bg-control-neutral-hover-muted p-3">
      <Checkbox
        id={`${colDef.colId}-filter-all`}
        isSelected={areAllSelected}
        isIndeterminate={selected.length > 0 && !areAllSelected}
        labelProps={{ label: t(BasicI18nKey.SelectAll) }}
        onChange={() => onSelect(areAllSelected ? [] : OPTIONS.map(({ value }) => value))}
      />
      <div
        role="group"
        aria-label={colDef.headerName ?? colDef.colId}
        className="flex flex-col gap-2 border-t border-tertiary pt-2"
      >
        {OPTIONS.map(({ value, label }) => (
          <Checkbox
            key={value}
            id={`${colDef.colId}-filter-${value}`}
            isSelected={selected.includes(value)}
            labelProps={{ label: t(label) }}
            onChange={(isSelected) => onToggle(value, isSelected)}
          />
        ))}
      </div>
      <div className="flex items-center justify-end">
        <OutlinedButton label={t(ButtonsI18nKey.Reset)} disabled={!selected.length} onClick={() => onSelect([])} />
      </div>
    </div>
  );
};

export default BooleanFilter;
