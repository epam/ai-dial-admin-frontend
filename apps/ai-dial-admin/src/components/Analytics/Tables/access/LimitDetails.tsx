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
  <Tooltip tooltip={details}>
    <button type="button" className={classNames('dial-small-text max-w-full truncate', className)}>
      {label}
      <span className="sr-only">: {details}</span>
    </button>
  </Tooltip>
);

export default LimitDetails;
