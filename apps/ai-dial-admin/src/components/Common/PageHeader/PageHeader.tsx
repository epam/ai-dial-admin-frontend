import { EllipsisTooltip } from '@epam/ai-dial-ui-kit';
import { FC, ReactNode } from 'react';

interface Props {
  title: ReactNode;
  children?: ReactNode;
  help?: ReactNode;
}

const PageHeader: FC<Props> = ({ title, children, help }) => (
  <header className="flex h-16 min-w-0 shrink-0 items-center gap-4 px-6">
    <h1 className="min-w-0 flex-1 dial-h1-text">
      <EllipsisTooltip contentClassName="truncate" text={title} />
    </h1>
    {(children || help) && (
      <div className="flex min-w-0 shrink items-center gap-4 overflow-x-auto">
        {children}
        {help}
      </div>
    )}
  </header>
);

export default PageHeader;
