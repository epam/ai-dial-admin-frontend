'use client';

import { FC, useId, useMemo, useState } from 'react';

import {
  DIAL_ICON_SIZE,
  DIAL_KIT_ICON_STROKE,
  Dropdown,
  DropdownOverlayRole,
  Input,
  MultiSelectTags,
  Notification,
  NotificationType,
  NotificationVariant,
} from '@epam/ai-dial-ui-kit';
import { IconChevronDown } from '@tabler/icons-react';
import classNames from 'classnames';

import ColumnPicker from '@/src/components/Analytics/Common/ColumnPicker/ColumnPicker';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

interface Props {
  tableName: string;
  fields: AnalyticsEntityField[];
  selected: string[];
  hasEnrichmentsFailed: boolean;
  onChange: (selected: string[]) => void;
}

const RoleColumnsField: FC<Props> = ({ tableName, fields, selected, hasEnrichmentsFailed, onChange }) => {
  const t = useI18n();
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [initial] = useState(selected);

  const offered = useMemo(() => {
    const known = new Set(fields.map((field) => field.name));
    const kept = [...new Set([...initial, ...selected])].filter((name) => !known.has(name));

    return [
      ...fields,
      ...kept.map((name): AnalyticsEntityField => ({ name, type: '' as AnalyticsFieldType, source: tableName })),
    ];
  }, [fields, initial, selected, tableName]);

  const tagOptions = useMemo(() => selected.map((name) => ({ value: name, label: name })), [selected]);
  const hasTags = selected.length > 0;
  const label = t(AnalyticsTableAccessI18nKey.SpecificColumns);

  return (
    <div className="flex flex-col gap-2">
      <Dropdown
        className="w-full"
        open={isOpen}
        overlayRole={DropdownOverlayRole.Dialog}
        overlayAriaLabel={label}
        renderOverlay={() => (
          <ColumnPicker
            className="p-2"
            fields={offered}
            selected={selected}
            isMultiple
            hasBulkSelect
            isSearchable
            onChange={onChange}
          />
        )}
        onOpenChange={setIsOpen}
      >
        <Input
          id={id}
          readOnly
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={label}
          placeholder={hasTags ? undefined : t(AnalyticsTableAccessI18nKey.ColumnsPlaceholder)}
          value=""
          iconAfter={
            <IconChevronDown
              size={DIAL_ICON_SIZE.MD}
              stroke={DIAL_KIT_ICON_STROKE}
              aria-hidden
              className={classNames(isOpen && 'rotate-180')}
            />
          }
          containerClassName="w-full"
          wrapperClassName={classNames('cursor-pointer', hasTags && '!h-auto min-h-[40px] flex-wrap py-2')}
          className={classNames('cursor-pointer', hasTags && 'w-0 min-w-0 flex-none p-0')}
        >
          {hasTags && (
            <MultiSelectTags
              options={tagOptions}
              selectedValues={selected}
              handleRemoveTag={(event, value) => {
                event.stopPropagation();
                onChange(selected.filter((name) => name !== value));
              }}
            />
          )}
        </Input>
      </Dropdown>
      {hasEnrichmentsFailed && (
        <Notification
          type={NotificationType.SectionMessage}
          variant={NotificationVariant.Warning}
          message={t(AnalyticsTableAccessI18nKey.ColumnsEnrichmentsFailed)}
        />
      )}
    </div>
  );
};

export default RoleColumnsField;
