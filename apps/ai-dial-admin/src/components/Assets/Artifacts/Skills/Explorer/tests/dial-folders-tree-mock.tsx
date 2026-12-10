import { DialFile } from '@epam/ai-dial-react-file-manager';
import { DropdownItem } from '@epam/ai-dial-ui-kit';
import { ReactNode } from 'react';

interface RowProps {
  item: DialFile;
  onItemClick: (item: DialFile) => void;
  renderItemActions: (item: DialFile) => ReactNode;
  getContextMenuItems?: (item: DialFile) => DropdownItem[];
}

const Row = ({ item, onItemClick, renderItemActions, getContextMenuItems }: RowProps) => (
  <li>
    <button onClick={() => onItemClick(item)}>{item.name}</button>
    {renderItemActions(item)}
    {getContextMenuItems?.(item).map((menuItem) => (
      <button key={menuItem.key} onClick={(domEvent) => menuItem.onClick?.({ key: menuItem.key, domEvent })}>
        {`${item.name}:${menuItem.label}`}
      </button>
    ))}
    <ul>
      {item.items?.map((child) => (
        <Row
          key={child.path}
          item={child}
          onItemClick={onItemClick}
          renderItemActions={renderItemActions}
          getContextMenuItems={getContextMenuItems}
        />
      ))}
    </ul>
  </li>
);

interface TreeProps {
  items: DialFile[];
  ariaLabel: string;
  onItemClick: (item: DialFile) => void;
  renderItemActions: (item: DialFile) => ReactNode;
  getContextMenuItems?: (item: DialFile) => DropdownItem[];
}

/**
 * Stand-in for the file manager's `DialFoldersTree`: every node is a button, with its inline row actions beside it
 * and each context-menu item as a button named `<node>:<item label>`.
 */
export const DialFoldersTreeMock = ({
  items,
  ariaLabel,
  onItemClick,
  renderItemActions,
  getContextMenuItems,
}: TreeProps) => (
  <ul role="tree" aria-label={ariaLabel}>
    {items.map((item) => (
      <Row
        key={item.path}
        item={item}
        onItemClick={onItemClick}
        renderItemActions={renderItemActions}
        getContextMenuItems={getContextMenuItems}
      />
    ))}
  </ul>
);
