import classNames from 'classnames';
import { FC, ReactNode } from 'react';

import PageLayout from '@/src/components/Common/PageTemplates/PageLayout';
import { DETAIL_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';

interface Props {
  header: ReactNode;
  children: ReactNode;
  aside?: ReactNode;
  modals?: ReactNode;
  bodyClassName?: string;
}

/**
 * One entity: breadcrumbs and actions in a single header row, tabs, a scrollable body.
 *
 * `header` is an entity header (`SimpleEntityHeader`, `AssetHeader`, …). Declare its buttons with `HeaderActions`: they
 * collapse into the "…" menu when the row is too narrow, a plain button does not. Breadcrumbs name pages and folders
 * only; a source tab such as `public` is neither.
 */
const DetailPage: FC<Props> = ({ header, children, aside, modals, bodyClassName }) => (
  <PageLayout
    className="relative w-full pb-14 lg:pb-0"
    bodyClassName={classNames(DETAIL_VIEW_SCROLL_CLASS_NAME, bodyClassName)}
    header={header}
    aside={aside}
    modals={modals}
  >
    {children}
  </PageLayout>
);

export default DetailPage;
