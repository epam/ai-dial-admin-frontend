'use client';

import { Label } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC } from 'react';

import LimitRows from '@/src/components/Assets/Platform/PolicyAssignments/LimitRows';
import { LimitRow } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  limits: LimitRow[];
  isDisabled?: boolean;
  className?: string;
  onChange: (limits: LimitRow[]) => void;
}

/** The day and month amounts of a budget, under their label. */
const LimitsField: FC<Props> = ({ limits, isDisabled, className, onChange }) => {
  const t = useI18n();

  return (
    <div className={classNames('flex flex-col gap-y-2', className)}>
      <Label label={t(PolicyAssignmentsI18nKey.Limit)} required />
      <LimitRows limits={limits} isDisabled={isDisabled} onChange={onChange} />
    </div>
  );
};

export default LimitsField;
