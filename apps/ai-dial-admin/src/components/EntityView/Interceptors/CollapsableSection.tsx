import React, { FC, ReactNode, useCallback, useState } from 'react';

import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import classNames from 'classnames';

import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';

interface Props {
  title: string;
  children: ReactNode;
  headerButton?: ReactNode;
}

// TODO: move to ui-kit after merging design systems (for all cases)
const CollapsableSection: FC<Props> = ({ title, children, headerButton }) => {
  const [isCollapsed, setIsCollapsed] = useState(true);

  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  return (
    // Unframed, like the Common Accordion sections on the other entity tabs.
    <div className={classNames('flex flex-col', !isCollapsed && 'flex-1')}>
      <div className="flex min-h-8 flex-row items-center">
        <button
          className="flex flex-1 items-center justify-between"
          onClick={toggleCollapse}
          aria-expanded={!isCollapsed}
        >
          <div className="flex flex-row items-center gap-2">
            {isCollapsed ? (
              <IconChevronRight className="text-secondary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
            ) : (
              <IconChevronDown className="text-secondary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
            )}
            <h3 className="dial-small-semi-text text-primary">{title}</h3>
          </div>
        </button>
        {!isCollapsed && headerButton}
      </div>
      <div className={classNames('flex flex-col h-full gap-6 pt-3', isCollapsed && 'hidden')}>{children}</div>
    </div>
  );
};

export default CollapsableSection;
