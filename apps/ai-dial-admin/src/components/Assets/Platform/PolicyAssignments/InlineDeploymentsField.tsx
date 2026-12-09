'use client';

import { Label } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { FC } from 'react';

import DeploymentsChoice from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsChoice';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';
import { usePackageOptions } from '@/src/components/Assets/Platform/PolicyAssignments/use-package-options';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  deployments: DeploymentsDraft;
  className?: string;
  onChange: (deployments: DeploymentsDraft) => void;
}

/** The covered models picked in place, for a step that cannot open another popup. */
const InlineDeploymentsField: FC<Props> = ({ deployments, className, onChange }) => {
  const t = useI18n();
  const { names: modelNames, isLoading: isLoadingModels } = useModelNames(true);
  const { packages, isLoading: isLoadingPackages } = usePackageOptions(true);

  return (
    <div className={classNames('flex flex-col gap-y-2', className)}>
      <Label label={t(PolicyAssignmentsI18nKey.Deployments)} required />
      <DeploymentsChoice
        deployments={deployments}
        modelNames={modelNames}
        isLoadingModels={isLoadingModels}
        packages={packages}
        isLoadingPackages={isLoadingPackages}
        onChange={onChange}
      />
    </div>
  );
};

export default InlineDeploymentsField;
