import { FC, ReactNode, useState } from 'react';

import Accordion from '@/src/components/Common/Accordion/Accordion';

interface Props {
  title: string;
  children: ReactNode;
  /** Shown only while the section is expanded. */
  headerButton?: ReactNode;
}

const CollapsableSection: FC<Props> = ({ title, children, headerButton }) => {
  const [isCollapsed, setIsCollapsed] = useState(true);

  // Always set when there is a button, so the header keeps the button's height while it is hidden.
  const actionButtons = headerButton ? <>{!isCollapsed && headerButton}</> : undefined;

  return (
    <Accordion
      title={title}
      actionButtons={actionButtons}
      shouldFillHeight
      // The grid spans the full width of the tab rather than aligning with the title.
      contentClassName="px-0"
      onCollapsedChange={setIsCollapsed}
    >
      {children}
    </Accordion>
  );
};

export default CollapsableSection;
