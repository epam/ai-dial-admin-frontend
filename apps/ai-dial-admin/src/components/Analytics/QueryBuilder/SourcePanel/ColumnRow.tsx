'use client';

import { FC } from 'react';

import classNames from 'classnames';

import ColumnFieldLabel from '@/src/components/Analytics/Common/ColumnPicker/ColumnFieldLabel';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';

interface Props {
  field: AnalyticsEntityField;
  isNested?: boolean;
}

const ColumnRow: FC<Props> = ({ field, isNested = false }) => (
  <li
    className={classNames(
      'flex h-8 items-center gap-3 rounded-lg pr-3 hover:bg-control-accent-alpha focus-within:bg-control-accent-alpha',
      isNested ? 'pl-17' : 'pl-13',
    )}
  >
    <ColumnFieldLabel field={field} />
    <span className="shrink-0 text-secondary dial-tiny-text">{field.type}</span>
  </li>
);

export default ColumnRow;
