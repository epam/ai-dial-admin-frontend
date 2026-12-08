'use client';

import { Label } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC } from 'react';

import Deployments from '@/src/components/Assets/Platform/PolicyAssignments/Deployments';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  deployments: DeploymentsDraft;
  isDisabled?: boolean;
  className?: string;
  onChange: (deployments: DeploymentsDraft) => void;
}

/** The covered models as a summary that is edited in a popup; the detail views use it. */
const DeploymentsField: FC<Props> = ({ deployments, isDisabled, className, onChange }) => {
  const t = useI18n();

  return (
    <div className={classNames('flex flex-col gap-y-2', className)}>
      <Label label={t(PolicyAssignmentsI18nKey.Deployments)} required />
      <Deployments deployments={deployments} isDisabled={isDisabled} onChange={onChange} />
    </div>
  );
};

export default DeploymentsField;
