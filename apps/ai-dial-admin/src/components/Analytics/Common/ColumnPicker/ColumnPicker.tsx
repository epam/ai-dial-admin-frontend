'use client';

import { FC, useId, useMemo, useState } from 'react';

import { Checkbox, Input, MenuItem, MenuItemMark } from '@epam/ai-dial-ui-kit';
import { IconSearch, IconShield } from '@tabler/icons-react';
import classNames from 'classnames';

import ColumnFieldLabel from '@/src/components/Analytics/Common/ColumnPicker/ColumnFieldLabel';
import ColumnTagGroup from '@/src/components/Analytics/Common/ColumnPicker/ColumnTagGroup';
import { groupColumnsByTag, selectedCount, toggledColumns } from '@/src/components/Analytics/Common/ColumnPicker/utils';
import { BasicI18nKey, EntitiesI18nKey, QueryChipsI18nKey, QuerySourcePanelI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';

interface Props {
  fields: AnalyticsEntityField[];
  selected: string[];
  tagOrder?: string[];
  isMultiple?: boolean;
  hasBulkSelect?: boolean;
  isSearchable?: boolean;
  className?: string;
  onChange: (selected: string[]) => void;
}

const names = (fields: AnalyticsEntityField[]): string[] => fields.map((field) => field.name);

const matches = (field: AnalyticsEntityField, term: string): boolean =>
  field.name.toLowerCase().includes(term) || (field.display_name ?? '').toLowerCase().includes(term);

const ColumnPicker: FC<Props> = ({
  fields,
  selected,
  tagOrder,
  isMultiple = false,
  hasBulkSelect = false,
  isSearchable = false,
  className,
  onChange,
}) => {
  const t = useI18n();
  const id = useId();
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [search, setSearch] = useState('');

  const isBulk = isMultiple && hasBulkSelect;
  const term = search.trim().toLowerCase();
  const visibleFields = useMemo(() => (term ? fields.filter((field) => matches(field, term)) : fields), [fields, term]);
  const tree = useMemo(() => groupColumnsByTag(visibleFields, tagOrder), [visibleFields, tagOrder]);
  const total = selectedCount(selected, fields);

  const onToggle = (targets: string[], isSelected: boolean) => onChange(toggledColumns(selected, targets, isSelected));

  const onToggleGroup = (tag: string) =>
    setCollapsed((prev) => (prev.includes(tag) ? prev.filter((entry) => entry !== tag) : [...prev, tag]));

  const renderField = (field: AnalyticsEntityField, isNested: boolean) => {
    const isSelected = selected.includes(field.name);

    if (!isMultiple) {
      return (
        <li key={field.name}>
          <MenuItem
            aria-pressed={isSelected}
            mark={MenuItemMark.Check}
            selected={isSelected}
            ellipsisLabel
            label={
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate">{field.display_name || field.name}</span>
                {field.sensitive && (
                  <>
                    <IconShield size={12} className="shrink-0 text-warning" aria-hidden />
                    <span className="sr-only">{t(QuerySourcePanelI18nKey.SensitiveData)}</span>
                  </>
                )}
              </span>
            }
            description={field.type}
            onClick={() => onChange([field.name])}
          />
        </li>
      );
    }

    return (
      <li
        key={field.name}
        className={classNames(
          'flex h-8 items-center gap-2 rounded pr-3 hover:bg-control-accent-alpha',
          isNested ? 'pl-10' : 'pl-3',
          isSelected && 'bg-control-accent-alpha',
        )}
      >
        <div className="min-w-0 flex-1">
          <Checkbox
            id={`${id}-${field.name}`}
            labelProps={{ label: <ColumnFieldLabel field={field} />, className: 'dial-small-text' }}
            isSelected={isSelected}
            onChange={(value) => onToggle([field.name], value)}
          />
        </div>
        <span className="shrink-0 text-secondary dial-tiny-text">{field.type}</span>
      </li>
    );
  };

  const hasRows = tree.groups.length > 0 || tree.untagged.length > 0;

  return (
    <div className={classNames('relative flex max-h-[360px] flex-col gap-0.5 overflow-y-auto', className)}>
      {isSearchable && (
        <Input
          aria-label={t(BasicI18nKey.Search)}
          placeholder={t(BasicI18nKey.Search)}
          iconBefore={<IconSearch size={16} aria-hidden />}
          containerClassName="mb-1"
          value={search}
          onChange={(value) => setSearch(value ?? '')}
        />
      )}
      {isBulk && (
        <div className="flex h-8 items-center rounded px-3 hover:bg-control-accent-alpha">
          <Checkbox
            id={`${id}-all`}
            labelProps={{ label: t(QueryChipsI18nKey.AllColumns), className: 'dial-small-text' }}
            isSelected={total > 0 && total === fields.length}
            isIndeterminate={total > 0 && total < fields.length}
            onChange={(value) => onToggle(names(fields), value)}
          />
        </div>
      )}
      {tree.groups.map((group) => {
        const count = selectedCount(selected, group.fields);

        return (
          <ColumnTagGroup
            key={group.tag}
            tag={group.tag}
            isExpanded={!collapsed.includes(group.tag)}
            toggleLabel={t(QueryChipsI18nKey.GroupColumns, { tag: group.tag })}
            headerClassName={isBulk ? 'pl-1 pr-3' : 'pl-2 pr-3'}
            leading={
              isBulk ? (
                <Checkbox
                  id={`${id}-tag-${group.tag}`}
                  aria-label={group.tag}
                  isSelected={count > 0 && count === group.fields.length}
                  isIndeterminate={count > 0 && count < group.fields.length}
                  onChange={(value) => onToggle(names(group.fields), value)}
                />
              ) : undefined
            }
            trailing={
              isBulk
                ? t(QueryChipsI18nKey.GroupSelected, { selected: String(count), total: String(group.fields.length) })
                : group.fields.length
            }
            onToggle={() => onToggleGroup(group.tag)}
          >
            {group.fields.map((field) => renderField(field, true))}
          </ColumnTagGroup>
        );
      })}
      {tree.untagged.length > 0 && (
        <ul className="flex flex-col gap-0.5">{tree.untagged.map((field) => renderField(field, isBulk))}</ul>
      )}
      {!hasRows && <p className="px-3 py-2 text-secondary dial-small-text">{t(EntitiesI18nKey.NoResults)}</p>}
    </div>
  );
};

export default ColumnPicker;
