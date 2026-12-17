'use client';

import classNames from 'classnames';
import { FC, ReactNode } from 'react';

interface Props {
  startTitle: string;
  start: ReactNode;
  endTitle?: string;
  end?: ReactNode;
}

interface PaneProps {
  title: string;
  children: ReactNode;
}

const Pane: FC<PaneProps> = ({ title, children }) => (
  <section aria-label={title} className="flex min-h-0 min-w-0 flex-col gap-y-2">
    <h3 className="dial-small-semi-text text-secondary pl-4 pt-2">{title}</h3>
    {children}
  </section>
);

/** Two records side by side, each in its own labelled pane; a pane left out gives its width to the other. */
const JsonPanes: FC<Props> = ({ startTitle, start, endTitle, end }) => (
  <div className={classNames('detail-page-json-editor grid h-full gap-x-4', end ? 'grid-cols-2' : 'grid-cols-1')}>
    <Pane title={startTitle}>{start}</Pane>
    {end && endTitle && <Pane title={endTitle}>{end}</Pane>}
  </div>
);

export default JsonPanes;
