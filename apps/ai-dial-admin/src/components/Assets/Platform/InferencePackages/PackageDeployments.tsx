'use client';

import { Avatar, ButtonAppearance, OutlinedButton, Popup, PrimaryButton } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';
import { FC, useCallback, useMemo, useState } from 'react';

import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';
import DeploymentRowsPicker from '@/src/components/Assets/Platform/InferencePackages/DeploymentRowsPicker';
import { DeploymentRow } from '@/src/components/Assets/Platform/InferencePackages/models';
import { useDeploymentRows } from '@/src/components/Assets/Platform/InferencePackages/use-deployment-rows';
import { getAvatarInitials } from '@/src/components/Grid/CellRenderers/utils';
import { ButtonsI18nKey, InferencePackagesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { getMemberLabel } from '@/src/utils/packages/members';

const AVATAR_SIZE = 32;

interface Props {
  /** The stored members: bare names, or a public alias as its url. */
  members: string[];
  onChange: (members: string[]) => void;
}

/**
 * The models and aliases a package names. The list shows each stored member by its bare name with a type marker;
 * changes are made in a popup and only applied by its Save, so cancelling leaves the page untouched. A member no
 * listed model or alias matches is still shown and kept, since Core accepts it.
 */
const PackageDeployments: FC<Props> = ({ members, onChange }) => {
  const t = useI18n();
  const isReadOnly = useIsReadOnlyAdmin();
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [draft, setDraft] = useState<string[]>(members);
  const { rows, isLoading } = useDeploymentRows(true);

  const kindLabels = useMemo<Record<DeploymentKind, string>>(
    () => ({
      [DeploymentKind.Model]: t(InferencePackagesI18nKey.DeploymentModel),
      [DeploymentKind.Alias]: t(InferencePackagesI18nKey.DeploymentAlias),
    }),
    [t],
  );

  const rowById = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);

  // Unlisted members are offered to the popup too, so changing the selection there cannot silently drop them.
  const pickerRows = useMemo<DeploymentRow[]>(() => {
    const unlisted = members.filter((member) => !rowById.has(member)).map((id) => ({ id, label: getMemberLabel(id) }));
    return [...rows, ...unlisted];
  }, [rows, rowById, members]);

  const onOpenPopup = useCallback(() => {
    setDraft(members);
    setIsPopupOpen(true);
  }, [members]);

  const onClosePopup = useCallback(() => setIsPopupOpen(false), []);

  const onSavePopup = useCallback(() => {
    onChange(draft);
    setIsPopupOpen(false);
  }, [draft, onChange]);

  return (
    <div className="flex flex-col gap-y-4">
      <ul className="flex flex-col gap-y-2" aria-label={t(InferencePackagesI18nKey.Deployments)}>
        {members.map((member) => {
          const label = getMemberLabel(member);
          const kind = rowById.get(member)?.kind;

          return (
            <li key={member} className="flex flex-row items-center gap-x-2">
              <Avatar
                name={label}
                initials={getAvatarInitials(label)}
                size={AVATAR_SIZE}
                textClassName="dial-small-text-semi"
              />
              <span className="dial-small-text text-primary">{label}</span>
              {kind && <span className="dial-tiny-text text-secondary">{kindLabels[kind]}</span>}
            </li>
          );
        })}
      </ul>
      {!isReadOnly && (
        <div>
          <PrimaryButton
            appearance={ButtonAppearance.Link}
            label={t(InferencePackagesI18nKey.AddDeployments)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} />}
            onClick={onOpenPopup}
          />
        </div>
      )}
      <Popup
        open={isPopupOpen}
        header={t(InferencePackagesI18nKey.AddDeploymentsTitle)}
        portalId="InferencePackageDeployments"
        onClose={onClosePopup}
      >
        <div className="flex flex-col gap-y-4 overflow-auto px-6 py-4">
          <DeploymentRowsPicker rows={pickerRows} selected={draft} isLoading={isLoading} onChange={setDraft} />
        </div>
        <div className="flex flex-row justify-end gap-2 px-6 py-4">
          <OutlinedButton label={t(ButtonsI18nKey.Cancel)} onClick={onClosePopup} />
          <PrimaryButton label={t(ButtonsI18nKey.Save)} disabled={draft.length === 0} onClick={onSavePopup} />
        </div>
      </Popup>
    </div>
  );
};

export default PackageDeployments;
