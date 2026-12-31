'use client';

import { Tooltip } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC } from 'react';

interface Props {
  label: string;
  details: string;
  className?: string;
}

const LimitDetails: FC<Props> = ({ label, details, className }) => (
  <Tooltip tooltip={details} asChild>
    <span
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- focus is how the tooltip is reached from the keyboard
      tabIndex={0}
      className={classNames(
        'dial-small-text inline-block max-w-full truncate rounded align-bottom',
        'focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent',
        className,
      )}
    >
      {label}
      <span className="sr-only">: {details}</span>
    </span>
  </Tooltip>
);

export default LimitDetails;
