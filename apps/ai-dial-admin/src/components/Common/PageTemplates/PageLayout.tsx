import classNames from 'classnames';
import { FC, ReactNode } from 'react';

interface Props {
  header: ReactNode;
  children: ReactNode;
  tabs?: ReactNode;
  /** A panel beside the body, on the page background. */
  aside?: ReactNode;
  modals?: ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * The frame of every page: a header row, tabs and one raised surface with the content. Pages use it through `ListPage`
 * (a title, listings and dashboards) or `DetailPage` (breadcrumbs, one entity) and pass only what they have.
 *
 * What the frame decides, so that a page does not:
 * - the first tab's text starts on the same vertical line as the title;
 * - the content is one surface. A folder tree shares it, divided by a 1px `border-tertiary` line, without its own
 *   background, gap or shadow.
 *
 * When a page does not fit, change the frame for all pages rather than laying out one page by hand.
 */
const PageLayout: FC<Props> = ({ header, children, tabs, aside, modals, className, bodyClassName }) => (
  <div className={classNames('flex min-h-0 flex-1 flex-col', className)}>
    {header}
    {tabs && (
      <div className="flex h-10 min-w-0 shrink-0 items-end px-3">
        <div className="min-w-0 flex-1">{tabs}</div>
      </div>
    )}
    <div className="flex min-h-0 flex-1 gap-4">
      <div
        className={classNames('min-h-0 min-w-0 flex-1 rounded-tl-xl bg-layer-raised-subtle shadow-md', bodyClassName)}
      >
        {children}
      </div>
      {aside}
    </div>
    {modals}
  </div>
);

export default PageLayout;
