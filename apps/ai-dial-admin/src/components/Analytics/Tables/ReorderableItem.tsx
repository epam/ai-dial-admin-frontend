'use client';

import { FC, KeyboardEvent, ReactNode, useLayoutEffect, useRef } from 'react';
import { useDrag, useDrop } from 'react-dnd';

import { IconGripVertical } from '@tabler/icons-react';
import classNames from 'classnames';

import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';

interface Props {
  id: string;
  itemType: string;
  count: number;
  handleLabel: string;
  className?: string;
  handleClassName?: string;
  findItem: (id: string) => number;
  moveItem: (id: string, atIndex: number) => void;
  onKeyboardMove?: (position: number) => void;
  children: ReactNode;
}

const ReorderableItem: FC<Props> = ({
  id,
  itemType,
  count,
  handleLabel,
  className,
  handleClassName,
  findItem,
  moveItem,
  onKeyboardMove,
  children,
}) => {
  const dragRef = useRef<HTMLDivElement | null>(null);
  const dropRef = useRef<HTMLDivElement | null>(null);
  const handleRef = useRef<HTMLButtonElement | null>(null);
  const isFocusPending = useRef(false);
  const originalIndex = findItem(id);

  const [{ isDragging }, drag, preview] = useDrag(
    () => ({
      type: itemType,
      item: { id, originalIndex },
      collect: (monitor) => ({ isDragging: monitor.isDragging() && monitor.getItem()?.id === id }),
      end: (item, monitor) => {
        if (!monitor.didDrop()) {
          moveItem(item.id, item.originalIndex);
        }
      },
    }),
    [id, itemType, originalIndex, moveItem],
  );
  const [, drop] = useDrop(
    () => ({
      accept: itemType,
      hover: (item: { id: string }) => {
        if (item.id !== id) {
          moveItem(item.id, findItem(id));
        }
      },
    }),
    [id, itemType, findItem, moveItem],
  );

  preview(drop(dropRef));
  drag(dragRef);

  useLayoutEffect(() => {
    if (isFocusPending.current) {
      isFocusPending.current = false;
      handleRef.current?.focus();
    }
  });

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    const target = findItem(id) + (event.key === 'ArrowUp' ? -1 : 1);
    if (target < 0 || target >= count) return;
    isFocusPending.current = true;
    moveItem(id, target);
    onKeyboardMove?.(target + 1);
  };

  return (
    <div ref={dropRef} className={className} style={{ opacity: isDragging ? 0 : 1 }}>
      <div
        ref={dragRef}
        className={classNames('flex shrink-0 cursor-move items-center text-secondary', handleClassName)}
      >
        <button
          ref={handleRef}
          type="button"
          aria-label={handleLabel}
          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
          className="flex items-center"
          onKeyDown={onKeyDown}
        >
          <IconGripVertical {...BASE_BUTTON_ICON_PROPS} aria-hidden />
        </button>
      </div>
      {children}
    </div>
  );
};

export default ReorderableItem;
