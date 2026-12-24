import classNames from 'classnames';
import { FC, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
}

const ListingSurface: FC<Props> = ({ children, className }) => (
  <div
    className={classNames('relative min-h-0 min-w-0 flex-1 rounded-tl-xl bg-layer-raised-subtle shadow-md', className)}
  >
    {children}
  </div>
);

export default ListingSurface;
