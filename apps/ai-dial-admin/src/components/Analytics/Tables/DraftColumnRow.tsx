'use client';

import { FC } from 'react';

import { Input, Select, Switch } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import ColumnValueCell from '@/src/components/Analytics/Tables/ColumnValueCell';
import ReorderableItem from '@/src/components/Analytics/Tables/ReorderableItem';
import { DRAFT_COLUMN_CELL_CLASS } from '@/src/components/Analytics/Tables/constants';
import { isNullableLockedType } from '@/src/components/Analytics/Tables/utils';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { COLUMN_TYPE_OPTIONS } from '@/src/constants/analytics/tables';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { ColumnRow, ColumnRowError } from '@/src/models/analytics/tables-ui';

const DRAFT_COLUMN_DRAG_TYPE = 'draft-column';

interface Props {
  row: ColumnRow;
  count: number;
  error?: ColumnRowError;
  isRemovable: boolean;
  findItem: (id: string) => number;
  moveItem: (id: string, atIndex: number) => void;
  onKeyboardMove: (position: number) => void;
  onChange: (patch: Partial<ColumnRow>) => void;
  onRemove: () => void;
  onOpenValues: () => void;
}

const DraftColumnRow: FC<Props> = ({
  row,
  count,
  error,
  isRemovable,
  findItem,
  moveItem,
  onKeyboardMove,
  onChange,
  onRemove,
  onOpenValues,
}) => {
  const t = useI18n();
  const isNullableLocked = isNullableLockedType(row.type);
  const nameError = error?.source_name || error?.name;
  const valueError = error?.element_type || error?.enum_values;

  const onTypeChange = (value: string | string[]) => {
    const type = value as AnalyticsFieldType;
    onChange({
      type,
      ...(isNullableLockedType(type) ? { nullable: false } : {}),
      ...(type !== AnalyticsFieldType.Array ? { element_type: '' } : {}),
      ...(type !== AnalyticsFieldType.Enum ? { enum_values: [] } : {}),
    });
  };

  return (
    <ReorderableItem
      id={row.id}
      itemType={DRAFT_COLUMN_DRAG_TYPE}
      count={count}
      handleLabel={t(AnalyticsTablesI18nKey.ReorderColumn)}
      className="flex items-start gap-2"
      handleClassName={classNames('h-10 justify-center', DRAFT_COLUMN_CELL_CLASS.handle)}
      findItem={findItem}
      moveItem={moveItem}
      onKeyboardMove={onKeyboardMove}
    >
      <Input
        id={`col-name-${row.id}`}
        aria-label={t(AnalyticsTablesI18nKey.ColumnName)}
        aria-required
        containerClassName={DRAFT_COLUMN_CELL_CLASS.name}
        value={row.name}
        error={nameError}
        invalid={Boolean(nameError)}
        onChange={(v) => onChange({ source_name: v ?? '', name: v ?? '' })}
      />
      <Input
        id={`col-display-name-${row.id}`}
        aria-label={t(AnalyticsTablesI18nKey.DisplayName)}
        containerClassName={DRAFT_COLUMN_CELL_CLASS.displayName}
        value={row.display_name}
        error={error?.display_name}
        invalid={Boolean(error?.display_name)}
        onChange={(v) => onChange({ display_name: v ?? '' })}
      />
      <Input
        id={`col-description-${row.id}`}
        aria-label={t(AnalyticsTablesI18nKey.Description)}
        containerClassName={DRAFT_COLUMN_CELL_CLASS.description}
        value={row.description}
        error={error?.description}
        invalid={Boolean(error?.description)}
        onChange={(v) => onChange({ description: v ?? '' })}
      />
      <Select
        id={`col-type-${row.id}`}
        ariaLabel={t(AnalyticsTablesI18nKey.Type)}
        className={DRAFT_COLUMN_CELL_CLASS.type}
        options={COLUMN_TYPE_OPTIONS}
        value={row.type}
        onChange={onTypeChange}
      />
      <div className={DRAFT_COLUMN_CELL_CLASS.value}>
        <ColumnValueCell row={row} error={valueError} onChange={onChange} onOpenValues={onOpenValues} />
      </div>
      <Input
        id={`col-tag-${row.id}`}
        aria-label={t(AnalyticsTablesI18nKey.Tag)}
        containerClassName={DRAFT_COLUMN_CELL_CLASS.tag}
        value={row.tag}
        error={error?.tag}
        invalid={Boolean(error?.tag)}
        onChange={(v) => onChange({ tag: v ?? '' })}
      />
      <div className={classNames('flex h-10 items-center justify-center', DRAFT_COLUMN_CELL_CLASS.toggle)}>
        <Switch
          id={`col-nullable-${row.id}`}
          labelProps={{ label: <span className="sr-only">{t(AnalyticsTablesI18nKey.Nullable)}</span> }}
          isOn={!isNullableLocked && row.nullable}
          disabled={isNullableLocked}
          onChange={(value) => onChange({ nullable: value })}
        />
      </div>
      <div className={classNames('flex h-10 items-center justify-center', DRAFT_COLUMN_CELL_CLASS.toggle)}>
        <Switch
          id={`col-sensitive-${row.id}`}
          labelProps={{ label: <span className="sr-only">{t(AnalyticsTablesI18nKey.Sensitive)}</span> }}
          isOn={row.sensitive}
          onChange={(value) => onChange({ sensitive: value })}
        />
      </div>
      <div className={classNames('flex h-10 items-center justify-center', DRAFT_COLUMN_CELL_CLASS.remove)}>
        <RemoveButton disabled={!isRemovable} onClick={onRemove} />
      </div>
    </ReorderableItem>
  );
};

export default DraftColumnRow;
