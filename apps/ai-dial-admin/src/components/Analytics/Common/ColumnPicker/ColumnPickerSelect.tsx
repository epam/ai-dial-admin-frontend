'use client';

import { FC, ReactNode, useId, useMemo, useState } from 'react';

import {
  DIAL_ICON_SIZE,
  DIAL_KIT_ICON_STROKE,
  Dropdown,
  DropdownOverlayRole,
  ErrorText,
  Input,
  Label,
  MultiSelectTags,
} from '@epam/ai-dial-ui-kit';
import { IconChevronDown } from '@tabler/icons-react';
import classNames from 'classnames';

import ColumnPicker from '@/src/components/Analytics/Common/ColumnPicker/ColumnPicker';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';

interface Props {
  id: string;
  ariaLabel: string;
  label: ReactNode;
  placeholder: string;
  fields: AnalyticsEntityField[];
  selected: string[];
  isMultiple?: boolean;
  isRequired?: boolean;
  isSearchable?: boolean;
  error?: string;
  className?: string;
  onChange: (selected: string[]) => void;
}

const ColumnPickerSelect: FC<Props> = ({
  id,
  ariaLabel,
  label,
  placeholder,
  fields,
  selected,
  isMultiple = false,
  isRequired = false,
  isSearchable = false,
  error,
  className,
  onChange,
}) => {
  const errorId = useId();
  const [isOpen, setIsOpen] = useState(false);

  const onPick = (next: string[]) => {
    onChange(next);
    if (!isMultiple) setIsOpen(false);
  };

  const hasTags = isMultiple && selected.length > 0;
  const tagOptions = useMemo(() => selected.map((name) => ({ value: name, label: name })), [selected]);
  const chevron = (
    <IconChevronDown
      size={DIAL_ICON_SIZE.MD}
      stroke={DIAL_KIT_ICON_STROKE}
      aria-hidden
      className={classNames(isOpen && 'rotate-180')}
    />
  );

  return (
    <div className={classNames('flex flex-col gap-1', className)}>
      <Label label={label} required={isRequired} />
      <Dropdown
        className="w-full"
        open={isOpen}
        overlayRole={DropdownOverlayRole.Dialog}
        overlayAriaLabel={ariaLabel}
        renderOverlay={() => (
          <ColumnPicker
            className="p-2"
            fields={fields}
            selected={selected}
            isMultiple={isMultiple}
            isSearchable={isSearchable}
            onChange={onPick}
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
          aria-label={ariaLabel}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? true : undefined}
          placeholder={hasTags ? undefined : placeholder}
          value={hasTags ? '' : (selected[0] ?? '')}
          invalid={Boolean(error)}
          iconAfter={chevron}
          containerClassName="w-full"
          wrapperClassName={classNames('cursor-pointer', hasTags && '!h-auto min-h-[40px] flex-wrap py-2')}
          className={classNames('cursor-pointer', hasTags && 'w-0 min-w-0 flex-none p-0')}
        >
          {hasTags && <MultiSelectTags options={tagOptions} selectedValues={selected} />}
        </Input>
      </Dropdown>
      {error && <ErrorText id={errorId} text={error} />}
    </div>
  );
};

export default ColumnPickerSelect;
