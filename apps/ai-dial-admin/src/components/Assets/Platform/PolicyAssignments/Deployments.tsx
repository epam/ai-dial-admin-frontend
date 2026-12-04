'use client';

import { Avatar, ButtonAppearance, CaptionText, OutlinedButton, Popup, PrimaryButton } from '@epam/ai-dial-ui-kit';
import { IconAlertTriangle, IconPlus } from '@tabler/icons-react';
import { FC, useCallback, useMemo, useState } from 'react';

import AllModelsBanner from '@/src/components/Assets/Platform/PolicyAssignments/AllModelsBanner';
import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import DeploymentsChoice from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsChoice';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';
import { usePackageOptions } from '@/src/components/Assets/Platform/PolicyAssignments/use-package-options';
import { getAvatarInitials } from '@/src/components/Grid/CellRenderers/utils';
import { ButtonsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { isDeploymentsValid, normalizeDeployments } from '@/src/utils/policies/deployments';

const AVATAR_SIZE = 32;

interface Props {
  deployments: DeploymentsDraft;
  /** Locks the section for an edit the user may not make, on top of the read-only admin lock. */
  isDisabled?: boolean;
  onChange: (deployments: DeploymentsDraft) => void;
}

/** The names a budget covers, each with an avatar. */
const DeploymentList: FC<{ names: string[] }> = ({ names }) => {
  const t = useI18n();

  return (
    <ul className="flex flex-col gap-y-2" aria-label={t(PolicyAssignmentsI18nKey.Deployments)}>
      {names.map((name) => (
        <li key={name} className="flex flex-row items-center gap-x-2">
          <Avatar
            name={name}
            initials={getAvatarInitials(name)}
            size={AVATAR_SIZE}
            textClassName="dial-small-text-semi"
          />
          <span className="dial-small-text text-primary">{name}</span>
        </li>
      ))}
    </ul>
  );
};

/**
 * The models a budget covers: a banner for "all models", otherwise the list of chosen ones. Changes are made in
 * a popup and only applied by its Save, so cancelling leaves the page untouched.
 */
const Deployments: FC<Props> = ({ deployments, isDisabled = false, onChange }) => {
  const t = useI18n();
  const isReadOnly = useIsReadOnlyAdmin() || isDisabled;
  const { names: modelNames, isLoading } = useModelNames(true);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const { packages, isLoading: isLoadingPackages } = usePackageOptions(true);
  const [draft, setDraft] = useState<DeploymentsDraft>(deployments);
  const isPackage = deployments.mode === DeploymentsMode.Package;
  const isUnsupported = deployments.mode === DeploymentsMode.Unsupported;
  const storedPackage = useMemo(
    () => (isPackage ? packages.find((item) => item.name === deployments.packageName) : undefined),
    [isPackage, packages, deployments.packageName],
  );
  const unsupportedEntries = useMemo(() => {
    if (!isUnsupported || deployments.rawObject == null) return [];
    return Array.isArray(deployments.rawObject) ? deployments.rawObject : [deployments.rawObject];
  }, [isUnsupported, deployments.rawObject]);

  const onOpenPopup = useCallback(() => {
    setDraft(deployments);
    setIsPopupOpen(true);
  }, [deployments]);

  const onClosePopup = useCallback(() => setIsPopupOpen(false), []);

  const onSavePopup = useCallback(() => {
    onChange(normalizeDeployments(draft));
    setIsPopupOpen(false);
  }, [draft, onChange]);

  return (
    <div className="flex flex-col gap-y-4">
      {deployments.mode === DeploymentsMode.All && <AllModelsBanner count={modelNames.length} />}
      {deployments.mode === DeploymentsMode.Specific && <DeploymentList names={deployments.names} />}
      {isPackage && (
        <div className="flex flex-col gap-y-1">
          <DeploymentList names={deployments.packageName ? [deployments.packageName] : []} />
          {storedPackage?.description && <CaptionText text={storedPackage.description} />}
          {!isLoadingPackages && !storedPackage && (
            <p className="flex flex-row items-center gap-x-1 dial-small-text text-warning" role="status">
              <IconAlertTriangle size={16} aria-hidden />
              {t(PolicyAssignmentsI18nKey.PackageMissing)}
            </p>
          )}
        </div>
      )}
      {isUnsupported && (
        <div className="flex flex-col gap-y-2">
          <DeploymentList names={unsupportedEntries} />
          <CaptionText text={t(PolicyAssignmentsI18nKey.DeploymentsUnsupported)} />
        </div>
      )}
      {!isReadOnly && !isUnsupported && (
        <div>
          <PrimaryButton
            appearance={ButtonAppearance.Link}
            label={t(isPackage ? PolicyAssignmentsI18nKey.ChangePackage : PolicyAssignmentsI18nKey.AddModels)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} />}
            onClick={onOpenPopup}
          />
        </div>
      )}
      <Popup
        open={isPopupOpen}
        header={t(PolicyAssignmentsI18nKey.AddModelsTitle)}
        portalId="PolicyAssignmentModels"
        onClose={onClosePopup}
      >
        <div className="flex flex-col gap-y-4 overflow-auto px-6 py-4">
          <DeploymentsChoice
            deployments={draft}
            modelNames={modelNames}
            isLoadingModels={isLoading}
            packages={packages}
            isLoadingPackages={isLoadingPackages}
            onChange={setDraft}
          />
        </div>
        <div className="flex flex-row justify-end gap-2 px-6 py-4">
          <OutlinedButton label={t(ButtonsI18nKey.Cancel)} onClick={onClosePopup} />
          <PrimaryButton label={t(ButtonsI18nKey.Save)} disabled={!isDeploymentsValid(draft)} onClick={onSavePopup} />
        </div>
      </Popup>
    </div>
  );
};

export default Deployments;
