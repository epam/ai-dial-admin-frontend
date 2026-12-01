'use client';

import { FC, KeyboardEvent, ReactNode, useCallback } from 'react';

import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import { EllipsisTooltip } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import { FoldersI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

interface Props {
  children?: ReactNode;
  folderName?: string;
  folderDescription?: string;
  isCollapsed: boolean;
  isAlwaysToggled?: boolean;
  toggleCollapse: () => void;
}

const RulesItemHeader: FC<Props> = ({
  children,
  folderName,
  folderDescription,
  isCollapsed,
  isAlwaysToggled,
  toggleCollapse,
}) => {
  const t = useI18n();

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggleCollapse();
      }
    },
    [toggleCollapse],
  );

  // A `div` rather than a `<button>`: the always-open variant renders action buttons inside it.
  const toggleProps = isAlwaysToggled
    ? {}
    : { role: 'button', tabIndex: 0, 'aria-expanded': !isCollapsed, onClick: toggleCollapse, onKeyDown };

  return (
    <div
      {...toggleProps}
      className={classNames(
        'flex items-center min-w-0',
        !isCollapsed && 'mb-4',
        isAlwaysToggled && 'cursor-default justify-between',
      )}
    >
      {!isAlwaysToggled &&
        (isCollapsed ? (
          <IconChevronRight className="text-secondary shrink-0" {...BASE_BUTTON_ICON_PROPS} />
        ) : (
          <IconChevronDown className="text-secondary shrink-0" {...BASE_BUTTON_ICON_PROPS} />
        ))}
      <div className="flex flex-col gap-1 min-w-0 overflow-hidden">
        <h3 className={classNames('min-w-0 dial-small-semi-text', !isAlwaysToggled && 'mx-2')}>
          <EllipsisTooltip contentClassName="truncate" text={folderName || t(FoldersI18nKey.Permissions)} />
        </h3>
        {folderDescription && <span className="dial-tiny-text text-secondary truncate">{folderDescription}</span>}
      </div>
      {children}
    </div>
  );
};

export default RulesItemHeader;
