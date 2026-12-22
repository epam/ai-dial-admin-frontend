'use client';

import { FC, ReactNode, useId, useState } from 'react';

import { Dropdown, DropdownOverlayRole, ErrorText, Input, Label, TagInput } from '@epam/ai-dial-ui-kit';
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

  const chevron = <IconChevronDown size={16} aria-hidden />;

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
        <div
          id={id}
          role="button"
          tabIndex={0}
          aria-label={ariaLabel}
          aria-describedby={error ? errorId : undefined}
          className="relative w-full"
        >
          {isMultiple ? (
            <>
              <TagInput
                readOnly
                collapseTagOverflow
                ariaLabel={ariaLabel}
                placeholder={placeholder}
                value={selected}
                invalid={Boolean(error)}
                fieldClassName="pr-10"
              />
              <span className="pointer-events-none absolute right-3 top-0 flex h-10 items-center text-secondary">
                {chevron}
              </span>
            </>
          ) : (
            <Input
              readOnly
              tabIndex={-1}
              placeholder={placeholder}
              value={selected[0] ?? ''}
              invalid={Boolean(error)}
              iconAfter={chevron}
            />
          )}
        </div>
      </Dropdown>
      {error && <ErrorText id={errorId} text={error} />}
    </div>
  );
};

export default ColumnPickerSelect;
