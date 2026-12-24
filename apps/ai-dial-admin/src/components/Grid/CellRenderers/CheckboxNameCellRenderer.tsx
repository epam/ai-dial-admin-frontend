import { ICellRendererParams } from 'ag-grid-community';

import { Avatar, Checkbox, DIAL_ICON_SIZE, EllipsisTooltip } from '@epam/ai-dial-ui-kit';

import { getAvatarInitials, getAvatarTextClassName } from '@/src/components/Grid/CellRenderers/utils';

export interface CheckboxNameCellRendererParams extends ICellRendererParams {
  /** Prefix of the checkbox ids, so rows of two grids on one page never share an id. */
  groupName: string;
  idField?: string;
  iconSize?: number;
}

const iconClassName = 'pointer-events-none absolute inset-0 [.ag-row-hover_&]:hidden group-focus-within/check:hidden';

/** The multi-select counterpart of `RadioNameCellRenderer`: an avatar that turns into a checkbox on hover or focus. */
const CheckboxNameCellRenderer = ({
  value,
  data,
  node,
  groupName,
  idField = 'id',
  iconSize = DIAL_ICON_SIZE.LG,
}: CheckboxNameCellRendererParams) => {
  const name = (value as string) ?? '';
  const rowId = (data?.[idField] as string) || node.id || name;
  const inputId = `${groupName}-${rowId}`;
  const isSelected = !!node.isSelected();

  const onToggle = (isChecked: boolean) => node.setSelected(isChecked, false, 'checkboxSelected');

  return (
    <div className="flex h-full items-center gap-2 overflow-hidden">
      <span
        className="group/check relative flex shrink-0 items-center justify-center"
        style={{ width: iconSize, height: iconSize }}
      >
        <Checkbox id={inputId} isSelected={isSelected} onChange={onToggle} />
        {!isSelected && (
          <Avatar
            name={name}
            initials={getAvatarInitials(name)}
            size={iconSize}
            className={iconClassName}
            textClassName={getAvatarTextClassName(iconSize)}
          />
        )}
      </span>

      <label htmlFor={inputId} className="min-w-0 cursor-pointer">
        <EllipsisTooltip className="dial-small-text text-primary" text={name} />
      </label>
    </div>
  );
};

export default CheckboxNameCellRenderer;
