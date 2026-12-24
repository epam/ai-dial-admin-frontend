import classNames from 'classnames';
import { FC, ReactNode } from 'react';

import PageHeader from '@/src/components/Common/PageHeader/PageHeader';
import PageLayout from '@/src/components/Common/PageTemplates/PageLayout';
import HelpButton from '@/src/components/Header/HelpButton/HelpButton';

interface Props {
  title: ReactNode;
  children: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  hasHelp?: boolean;
  bodyClassName?: string;
}

/**
 * A listing or a dashboard: a title, actions, optional source tabs and the content.
 *
 * Its grid takes the `listing-page-grid` class, which owns the 40px inset of the first column and the 24px row icons.
 * A name column uses `DisplayNameCellRenderer`: initials or the entity's own picture, never an icon per entity type.
 */
const ListPage: FC<Props> = ({ title, children, actions, tabs, hasHelp = true, bodyClassName }) => (
  <PageLayout
    className="size-full min-w-0"
    bodyClassName={classNames('relative', bodyClassName)}
    header={
      <PageHeader title={title} help={hasHelp && <HelpButton isPageHeader />}>
        {actions}
      </PageHeader>
    }
    tabs={tabs}
  >
    {children}
  </PageLayout>
);

export default ListPage;
