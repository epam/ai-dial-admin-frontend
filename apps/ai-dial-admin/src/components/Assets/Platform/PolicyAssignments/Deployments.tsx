'use client';

import {
  Avatar,
  ButtonAppearance,
  OutlinedButton,
  Popup,
  PrimaryButton,
  RadioGroup,
  RadioGroupOrientation,
} from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';
import { FC, useCallback, useMemo, useState } from 'react';

import AllModelsBanner from '@/src/components/Assets/Platform/PolicyAssignments/AllModelsBanner';
import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import DeploymentsPicker from '@/src/components/Assets/Platform/PolicyAssignments/DeploymentsPicker';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';
import { getAvatarInitials } from '@/src/components/Grid/CellRenderers/utils';
import { ButtonsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { isDeploymentsValid } from '@/src/utils/policies/deployments';

const AVATAR_SIZE = 32;

interface Props {
  deployments: DeploymentsDraft;
  /** Locks the section for an edit the user may not make, on top of the read-only admin lock. */
  isDisabled?: boolean;
  onChange: (deployments: DeploymentsDraft) => void;
}

/**
 * The models a budget covers: a banner for "all models", otherwise the list of chosen ones. Changes are made in
 * a popup and only applied by its Save, so cancelling leaves the page untouched.
 */
const Deployments: FC<Props> = ({ deployments, isDisabled = false, onChange }) => {
  const t = useI18n();
  const isReadOnly = useIsReadOnlyAdmin() || isDisabled;
  const { names: modelNames, isLoading } = useModelNames(true);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [draft, setDraft] = useState<DeploymentsDraft>(deployments);

  const modeItems = useMemo(
    () => [
      { value: DeploymentsMode.All, label: t(PolicyAssignmentsI18nKey.DeploymentsAll) },
      { value: DeploymentsMode.Specific, label: t(PolicyAssignmentsI18nKey.DeploymentsSpecific) },
    ],
    [t],
  );

  const onOpenPopup = useCallback(() => {
    setDraft(deployments);
    setIsPopupOpen(true);
  }, [deployments]);

  const onClosePopup = useCallback(() => setIsPopupOpen(false), []);

  const onSavePopup = useCallback(() => {
    onChange(draft);
    setIsPopupOpen(false);
  }, [draft, onChange]);

  const onChangeMode = useCallback(
    (mode: string) => setDraft((current) => ({ ...current, mode: mode as DeploymentsMode })),
    [],
  );
  const onChangeNames = useCallback((names: string[]) => setDraft({ mode: DeploymentsMode.Specific, names }), []);

  return (
    <div className="flex flex-col gap-y-4">
      {deployments.mode === DeploymentsMode.All ? (
        <AllModelsBanner count={modelNames.length} />
      ) : (
        <ul className="flex flex-col gap-y-2" aria-label={t(PolicyAssignmentsI18nKey.Deployments)}>
          {deployments.names.map((name) => (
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
      )}
      {!isReadOnly && (
        <div>
          <PrimaryButton
            appearance={ButtonAppearance.Link}
            label={t(PolicyAssignmentsI18nKey.AddModels)}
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
          <RadioGroup
            id="deployments-mode"
            items={modeItems}
            value={draft.mode}
            orientation={RadioGroupOrientation.Column}
            aria-label={t(PolicyAssignmentsI18nKey.Deployments)}
            onChange={onChangeMode}
          />
          {draft.mode === DeploymentsMode.All ? (
            <AllModelsBanner count={modelNames.length} />
          ) : (
            <DeploymentsPicker
              names={modelNames}
              selected={draft.names}
              isLoading={isLoading}
              onChange={onChangeNames}
            />
          )}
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
