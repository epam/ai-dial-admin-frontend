'use client';

import { FC, ReactNode, useId } from 'react';

import { Badge, ElementSize, GhostIconButton } from '@epam/ai-dial-ui-kit';
import { IconCaretDownFilled, IconCaretRightFilled } from '@tabler/icons-react';
import classNames from 'classnames';

interface Props {
  tag: string;
  isExpanded: boolean;
  toggleLabel: string;
  headerClassName?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  children: ReactNode;
  onToggle: () => void;
}

const ColumnTagGroup: FC<Props> = ({
  tag,
  isExpanded,
  toggleLabel,
  headerClassName,
  leading,
  trailing,
  children,
  onToggle,
}) => {
  const listId = useId();
  const ToggleIcon = isExpanded ? IconCaretDownFilled : IconCaretRightFilled;
  const hasLeading = leading != null;

  return (
    <div className="flex flex-col gap-0.5">
      {hasLeading ? (
        <div
          className={classNames('flex h-8 items-center gap-1 rounded hover:bg-control-accent-alpha', headerClassName)}
        >
          <GhostIconButton
            size={ElementSize.Small}
            aria-label={toggleLabel}
            aria-expanded={isExpanded}
            aria-controls={listId}
            icon={<ToggleIcon size={12} aria-hidden />}
            onClick={onToggle}
          />
          {leading}
          <Badge label={tag} />
          <span className="ml-auto text-secondary dial-tiny-text">{trailing}</span>
        </div>
      ) : (
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={listId}
          className={classNames(
            'flex h-8 w-full items-center gap-1 rounded-lg text-secondary hover:bg-control-accent-alpha focus-visible:bg-control-accent-alpha',
            headerClassName,
          )}
          onClick={onToggle}
        >
          <span className="flex size-4 shrink-0 items-center justify-center">
            <ToggleIcon size={12} aria-hidden />
          </span>
          <Badge label={tag} />
          <span className="ml-auto dial-tiny-text">{trailing}</span>
        </button>
      )}
      {isExpanded && (
        <ul id={listId} className="flex flex-col gap-0.5">
          {children}
        </ul>
      )}
    </div>
  );
};

export default ColumnTagGroup;
