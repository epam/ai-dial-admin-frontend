import { FC, ReactNode } from 'react';

import classNames from 'classnames';

interface Props {
  isLoading: boolean;
  children: ReactNode;
}

const PackagesLoadingShimmer: FC<Props> = ({ isLoading, children }) => (
  <div className={classNames('contents', isLoading && 'shimmer-cards pointer-events-none')} aria-busy={isLoading}>
    <div className="contents">{children}</div>
  </div>
);

export default PackagesLoadingShimmer;
