'use client';

import { FC, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { IconTrashX } from '@tabler/icons-react';
import classNames from 'classnames';

import AdaptiveHeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/AdaptiveHeaderActions';
import ChangedEntityButtons from '@/src/components/EntityHeaderControls/Buttons/ChangedEntityButtons';
import DeleteConfirmationModal from '@/src/components/EntityView/Modals/Delete/Delete';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import {
  BASE_BUTTON_ICON_PROPS,
  SELECT_ENTITY_HEADER_CLASS,
  SELECT_ENTITY_MOBILE_HEADER_CLASS,
} from '@/src/constants/main-layout';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useIsMobileScreen } from '@/src/hooks/use-is-mobile-screen';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useIsOnlyTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';
import { AssetListItem } from '@/src/models/dial/asset-list-item';
import { DialSkillResource } from '@/src/models/dial/resource';
import { ServerActionResponse } from '@/src/models/server-action';
import { ApplicationRoute } from '@/src/types/routes';

export interface SkillButtonsWrapperProps {
  view: ApplicationRoute;
  entity: DialSkillResource;
  etag?: string;
  isChanged: boolean;
  children?: ReactNode;
  getAssetContext?: () => AssetsFolderContextReader<AssetListItem>;
  onDiscard: () => void;
  onSave: () => void;
  onRemove: (entity: string) => Promise<ServerActionResponse>;
}

/**
 * Skill-specific Save/Discard and Delete controls. `ConversationButtonsWrapper` is the precedent
 * for keeping type-specific lifecycle handling outside the shared asset wrapper.
 */
const SkillButtonsWrapper: FC<SkillButtonsWrapperProps> = ({
  view,
  entity,
  etag,
  children,
  isChanged,
  onDiscard,
  onSave,
  onRemove,
  getAssetContext,
}) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { dispatch } = useSaveValidationContext();

  const isTablet = useIsOnlyTabletScreen();
  const isMobile = useIsMobileScreen();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [containerClassName, setContainerClassName] = useState(SELECT_ENTITY_HEADER_CLASS);

  const onOpenModal = useCallback(() => setIsModalOpen(true), []);
  const onCloseModal = useCallback(() => setIsModalOpen(false), []);

  useEffect(() => {
    setContainerClassName(
      classNames(SELECT_ENTITY_HEADER_CLASS, (isTablet || isMobile) && SELECT_ENTITY_MOBILE_HEADER_CLASS),
    );
  }, [isTablet, isMobile]);

  const onStartDiscard = useCallback(() => {
    dispatch({ type: ValidationActionType.Reset });
    onDiscard();
  }, [dispatch, onDiscard]);

  const deleteAction = useMemo(
    () => ({
      id: 'delete',
      label: t(ButtonsI18nKey.Delete),
      icon: <IconTrashX {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
      onClick: onOpenModal,
      appearance: 'danger' as const,
    }),
    [t, onOpenModal],
  );

  return (
    <>
      <div className={classNames(containerClassName, 'min-w-0 flex-1')}>
        {isReadOnlyAdmin ? null : isChanged ? (
          <ChangedEntityButtons onDiscard={onStartDiscard} onSave={onSave} saveLabel={t(ButtonsI18nKey.Save)} />
        ) : (
          <div className="flex flex-row items-center justify-end w-full min-w-0 gap-x-4">
            <AdaptiveHeaderActions deleteAction={deleteAction}>{children}</AdaptiveHeaderActions>
          </div>
        )}
      </div>
      {isModalOpen &&
        createPortal(
          <DeleteConfirmationModal
            entity={entity}
            onRemoveEntity={onRemove}
            view={view}
            onCloseModal={onCloseModal}
            getAssetContext={getAssetContext}
            isSelectedView={true}
            etag={etag}
          />,
          document.body,
        )}
    </>
  );
};

export default SkillButtonsWrapper;
