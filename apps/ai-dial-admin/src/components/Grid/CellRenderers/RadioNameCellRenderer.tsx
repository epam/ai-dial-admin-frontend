import { ICellRendererParams } from 'ag-grid-community';

import { Avatar, DIAL_ICON_SIZE, EllipsisTooltip, Radio } from '@epam/ai-dial-ui-kit';

import { getAvatarInitials, getAvatarTextClassName } from '@/src/components/Grid/CellRenderers/utils';

export interface RadioNameCellRendererParams extends ICellRendererParams {
  /** Radio group name shared by every row, so the browser treats the column as one radio group. */
  groupName: string;
  idField?: string;
  iconSize?: number;
}

const iconClassName = 'pointer-events-none absolute inset-0 [.ag-row-hover_&]:hidden group-focus-within/radio:hidden';

const RadioNameCellRenderer = ({
  value,
  data,
  node,
  groupName,
  idField = 'id',
  iconSize = DIAL_ICON_SIZE.LG,
}: RadioNameCellRendererParams) => {
  const name = (value as string) ?? '';
  const rowId = (data?.[idField] as string) || node.id || name;
  const inputId = `${groupName}-${rowId}`;
  const isSelected = !!node.isSelected();

  const onSelect = () => node.setSelected(true);

  return (
    <div className="flex h-full items-center gap-2 overflow-hidden">
      <span
        className="group/radio relative flex shrink-0 items-center justify-center"
        style={{ width: iconSize, height: iconSize }}
      >
        <Radio name={groupName} value={rowId} id={inputId} isSelected={isSelected} onChange={onSelect} />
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

export default RadioNameCellRenderer;
