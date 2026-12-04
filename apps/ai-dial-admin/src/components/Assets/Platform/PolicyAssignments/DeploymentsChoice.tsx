'use client';

import { RadioGroup, RadioGroupOrientation } from '@epam/ai-dial-ui-kit';
import { FC, useCallback, useMemo } from 'react';

import { PackageOption } from '@/src/components/Assets/Platform/InferencePackages/models';
import AllModelsBanner from '@/src/components/Assets/Platform/PolicyAssignments/AllModelsBanner';
import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import DeploymentsPicker from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsPicker';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PackagePicker from '@/src/components/Assets/Platform/PolicyAssignments/PackagePicker';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  deployments: DeploymentsDraft;
  modelNames: string[];
  isLoadingModels?: boolean;
  packages: PackageOption[];
  isLoadingPackages?: boolean;
  onChange: (deployments: DeploymentsDraft) => void;
}

/** The three exclusive ways to say which deployments a budget covers, each with its own picker. */
const DeploymentsChoice: FC<Props> = ({
  deployments,
  modelNames,
  isLoadingModels,
  packages,
  isLoadingPackages,
  onChange,
}) => {
  const t = useI18n();

  const modeItems = useMemo(
    () => [
      { value: DeploymentsMode.All, label: t(PolicyAssignmentsI18nKey.DeploymentsAll) },
      { value: DeploymentsMode.Specific, label: t(PolicyAssignmentsI18nKey.DeploymentsSpecific) },
      { value: DeploymentsMode.Package, label: t(PolicyAssignmentsI18nKey.DeploymentsPackage) },
    ],
    [t],
  );

  const onChangeMode = useCallback(
    (mode: string) => onChange({ ...deployments, mode: mode as DeploymentsMode }),
    [deployments, onChange],
  );
  const onChangeNames = useCallback(
    (names: string[]) => onChange({ ...deployments, mode: DeploymentsMode.Specific, names }),
    [deployments, onChange],
  );
  const onChangePackage = useCallback(
    (packageName: string) => onChange({ ...deployments, mode: DeploymentsMode.Package, packageName }),
    [deployments, onChange],
  );

  return (
    <div className="flex flex-col gap-y-4">
      <RadioGroup
        id="deployments-mode"
        items={modeItems}
        value={deployments.mode}
        orientation={RadioGroupOrientation.Column}
        aria-label={t(PolicyAssignmentsI18nKey.Deployments)}
        onChange={onChangeMode}
      />
      {deployments.mode === DeploymentsMode.All && <AllModelsBanner count={modelNames.length} />}
      {deployments.mode === DeploymentsMode.Specific && (
        <DeploymentsPicker
          names={modelNames}
          selected={deployments.names}
          isLoading={isLoadingModels}
          onChange={onChangeNames}
        />
      )}
      {deployments.mode === DeploymentsMode.Package && (
        <PackagePicker
          packages={packages}
          selected={deployments.packageName}
          isLoading={isLoadingPackages}
          onChange={onChangePackage}
        />
      )}
    </div>
  );
};

export default DeploymentsChoice;
