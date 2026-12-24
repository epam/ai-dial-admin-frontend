'use client';

import { FC, useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { IconTrashX } from '@tabler/icons-react';
import classNames from 'classnames';

import AdaptiveHeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/AdaptiveHeaderActions';
import { showEditorErrorNotifications } from '@/src/components/EntityHeaderControls/Buttons/utils';
import JsonToggles from '@/src/components/EntityHeaderControls/JsonToggle/JsonToggle';
import DeleteConfirmationModal from '@/src/components/EntityView/Modals/Delete/Delete';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import {
  BASE_BUTTON_ICON_PROPS,
  SELECT_ENTITY_HEADER_CLASS,
  SELECT_ENTITY_MOBILE_HEADER_CLASS,
} from '@/src/constants/main-layout';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useAppContext } from '@/src/context/AppContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useIsMobileScreen } from '@/src/hooks/use-is-mobile-screen';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useIsOnlyTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';
import { AssetListItem } from '@/src/models/dial/asset-list-item';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { DialPrompt } from '@/src/models/dial/prompt';
import AssetChangedEntityButtons from '@/src/components/EntityHeaderControls/Buttons/AssetChangedEntityButtons';
import { SimpleButtonsWrapperProps } from './SimpleButtonsWrapper';

export interface AssetButtonsWrapperProps extends Omit<
  SimpleButtonsWrapperProps<AssetWithVersion | DialPrompt>,
  'onSave'
> {
  getAssetContext?: () => AssetsFolderContextReader<AssetListItem>;
  onSave?: () => void;
}

const AssetButtonsWrapper: FC<AssetButtonsWrapperProps> = ({
  view,
  entity,
  etag,
  jsonConfiguration,
  children,
  isChanged,
  isSaving,
  isSaveDisabled,
  onDiscard,
  onSave,
  onRemove,
  getAssetContext,
}) => {
  const t = useI18n();
  const { sidebar } = useAppContext();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const isEditorEnabled = jsonConfiguration?.isEditorEnabled;
  const { dispatch, jsonErrors } = useSaveValidationContext();
  const { showNotification } = useNotification();

  const isTablet = useIsOnlyTabletScreen();
  const isMobile = useIsMobileScreen();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [containerClassName, setContainerClassName] = useState(SELECT_ENTITY_HEADER_CLASS);

  const onOpenModal = useCallback(() => {
    setIsModalOpen(true);
  }, [setIsModalOpen]);

  const onCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, [setIsModalOpen]);

  useEffect(() => {
    setContainerClassName(
      classNames(SELECT_ENTITY_HEADER_CLASS, (isTablet || isMobile) && SELECT_ENTITY_MOBILE_HEADER_CLASS),
    );
  }, [isTablet, isMobile]);

  const onStartDiscard = useCallback(() => {
    dispatch({ type: ValidationActionType.Reset });

    onDiscard?.();
  }, [dispatch, onDiscard]);

  const onTryToSave = useCallback(() => {
    if (jsonErrors?.length) {
      const errorNotifications = showEditorErrorNotifications(jsonErrors, showNotification, t);
      dispatch({ type: ValidationActionType.SetJsonEditorNotifications, errors: errorNotifications });
    } else {
      onSave?.();
    }
  }, [jsonErrors, showNotification, t, dispatch, onSave]);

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
        {!isReadOnlyAdmin && isChanged && (
          <AssetChangedEntityButtons
            onDiscard={onStartDiscard}
            isEditorEnabled={isEditorEnabled}
            isSaving={isSaving}
            isSaveDisabled={isSaveDisabled}
            onSave={onTryToSave}
          />
        )}
        <div className="min-w-0 flex-1" hidden={sidebar.isTryOutOpen || (!isReadOnlyAdmin && isChanged)}>
          {isReadOnlyAdmin ? (
            <JsonToggles isEditorEnabled={isEditorEnabled} onToggleEditor={jsonConfiguration?.onToggleEditor} />
          ) : (
            <div className="flex flex-row items-center justify-end w-full min-w-0 gap-x-4">
              {!isEditorEnabled && (
                <AdaptiveHeaderActions deleteAction={deleteAction}>{children}</AdaptiveHeaderActions>
              )}
              <JsonToggles isEditorEnabled={isEditorEnabled} onToggleEditor={jsonConfiguration?.onToggleEditor} />
            </div>
          )}
        </div>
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

export default AssetButtonsWrapper;
