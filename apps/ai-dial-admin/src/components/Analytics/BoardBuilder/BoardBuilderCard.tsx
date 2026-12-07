import { FC, ReactNode } from 'react';

import classNames from 'classnames';

interface Props {
  label: string;
  labelId?: string;
  className?: string;
  children: ReactNode;
}

const BoardBuilderCard: FC<Props> = ({ label, labelId, className, children }) => (
  <section
    aria-label={labelId ? undefined : label}
    className={classNames('flex min-w-0 flex-col gap-2 rounded border border-primary bg-layer-raised p-4', className)}
  >
    <h3 id={labelId} className="dial-tiny-semi-text uppercase text-accent">
      {label}
    </h3>
    {children}
  </section>
);

export default BoardBuilderCard;
