'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import {
  NotificationVariant,
  Notification,
  NotificationType,
  ConfirmationPopup,
  OutlinedButton,
  PrimaryButton,
  Textarea,
} from '@epam/ai-dial-ui-kit';
import { IconCircleX, IconWorldOff, IconWorldShare } from '@tabler/icons-react';
import classNames from 'classnames';

import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { approvePublication, declinePublication, deletePublication } from '@/src/app/actions/publications';
import ChangedEntityButtons from '@/src/components/EntityHeaderControls/Buttons/ChangedEntityButtons';
import { DECLINE_REASON_MAX_LENGTH, DECLINE_REASON_MIN_LENGTH } from '@/src/components/EntityHeaderControls/constants';
import { showEditorErrorNotifications } from '@/src/components/EntityHeaderControls/Buttons/utils';
import JsonToggles from '@/src/components/EntityHeaderControls/JsonToggle/JsonToggle';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import { ButtonsI18nKey, DeleteI18nKey, ErrorI18nKey, PublicationsI18nKey } from '@/src/constants/i18n';
import {
  BASE_BUTTON_ICON_PROPS,
  SELECT_ENTITY_HEADER_CLASS,
  SELECT_ENTITY_MOBILE_HEADER_BUTTONS_CLASS,
  SELECT_ENTITY_MOBILE_HEADER_CLASS,
} from '@/src/constants/main-layout';
import { ROOT_FOLDER } from '@/src/constants/file';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useIsMobileScreen } from '@/src/hooks/use-is-mobile-screen';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useIsOnlyTabletScreen } from '@/src/hooks/use-is-tablet-screen';
import { useI18n } from '@/src/locales/client';
import { AssetListItem } from '@/src/models/dial/asset-list-item';
import { ActionType, Publication } from '@/src/models/dial/publications';
import { ApplicationRoute } from '@/src/types/routes';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { canDecidePublicationAt } from '@/src/utils/org-units/access';
import { getPublicationTargetPaths } from '@/src/utils/org-units/publication-targets';
import { getModalsTranslations, getPublicationEntityLabel, isAddAction } from '@/src/utils/publications';
import { addTrailingSlash } from '@/src/utils/url';

export interface PublicationsButtonsWrapperProps<T> {
  view: ApplicationRoute;
  isChanged: boolean;
  jsonConfiguration?: JsonConfiguration;
  entity: T;
  isOnlyDeleteAvailable?: boolean;
  getAssetContext?: () => AssetsFolderContextReader<AssetListItem>;

  onDiscard: () => void;
  onSave: () => void;
}

const PublicationsButtonsWrapper = <T extends Publication>({
  view,
  entity,
  jsonConfiguration,
  isChanged,
  isOnlyDeleteAvailable,
  getAssetContext,
  onDiscard,
  onSave,
}: PublicationsButtonsWrapperProps<T>) => {
  const t = useI18n();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { isUnitMode, userAccess } = useAppContext();
  // A unit user may decide a request only when every unit it touches grants publications read and write.
  const canDecide = useMemo(
    () => !isUnitMode || canDecidePublicationAt(userAccess.units, getPublicationTargetPaths(entity)),
    [isUnitMode, userAccess.units, entity],
  );
  const isEditorEnabled = jsonConfiguration?.isEditorEnabled;
  const { isValid, dispatch, jsonErrors } = useSaveValidationContext();
  const { showNotification } = useNotification();
  const router = useRouter();
  const isTablet = useIsOnlyTabletScreen();
  const isMobile = useIsMobileScreen();
  const isDisableSave = useMemo(() => (isEditorEnabled ? false : !isValid), [isEditorEnabled, isValid]);
  const action = useMemo(() => entity.action, [entity.action]);

  const [containerClassName, setContainerClassName] = useState(SELECT_ENTITY_HEADER_CLASS);
  const [buttonsClassName, setButtonsClassName] = useState('');

  const [keys, setKeys] = useState<Record<string, string>>({});

  const approveButtonClassName = `${isAddAction(action) ? '' : 'bg-control-error-active'}`;

  const [isApproveModalOpen, setIsOpenApproveModal] = useState(false);
  const [isDeclineModalOpen, setIsOpenDeclineModal] = useState(false);
  const [isDeleteModalOpen, setIsOpenDeleteModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const declineErrorMessage = useMemo(() => {
    const value = declineReason.trim();
    if (!value || value.length < DECLINE_REASON_MIN_LENGTH)
      return t(ErrorI18nKey.CommentError, { min: DECLINE_REASON_MIN_LENGTH });
    if (value.length > DECLINE_REASON_MAX_LENGTH)
      return t(ErrorI18nKey.CommentMaxLengthError, { max: DECLINE_REASON_MAX_LENGTH });
    return '';
  }, [declineReason, t]);

  const onApprove = useCallback(() => {
    const prepareApplication = view === ApplicationRoute.ApplicationPublications && isAddAction(action);
    const approval = prepareApplication ? approvePublication(entity.path, true) : approvePublication(entity.path);
    approval.then((res) => {
      if (res.success) {
        const isPublish = isAddAction(action);
        const entityLabel = getPublicationEntityLabel(view, t);
        showNotification(
          getSuccessNotification(
            t(
              isPublish ? PublicationsI18nKey.NotificationPublishTitle : PublicationsI18nKey.NotificationUnpublishTitle,
              {
                entity: entityLabel,
              },
            ),
            t(
              isPublish
                ? PublicationsI18nKey.NotificationPublishDescription
                : PublicationsI18nKey.NotificationUnpublishDescription,
              { entity: entityLabel, entityId: entity.requestName },
            ),
          ),
        );
        if (isPublish) {
          getAssetContext?.().fetchFiles(addTrailingSlash(ROOT_FOLDER), true);
        }
        router.push(ApplicationRoute.Publications);
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        if (prepareApplication) {
          router.refresh();
        }
      }
    });
  }, [action, entity.path, entity.requestName, getAssetContext, router, showNotification, t, view]);

  const onDecline = useCallback(
    (comment: string) => {
      declinePublication(entity.path, comment).then((res) => {
        if (res.success) {
          const entityLabel = getPublicationEntityLabel(view, t);
          showNotification(
            getSuccessNotification(
              t(PublicationsI18nKey.NotificationDeclineTitle, { entity: entityLabel }),
              t(PublicationsI18nKey.NotificationDeclineDescription, {
                entity: entityLabel,
                entityId: entity.requestName,
              }),
            ),
          );
          router.push(ApplicationRoute.Publications);
        } else {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });
    },
    [entity.path, entity.requestName, router, showNotification, t, view],
  );

  const onDelete = useCallback(() => {
    deletePublication(entity.path).then((res) => {
      if (res.success) {
        const entityLabel = getPublicationEntityLabel(view, t);
        showNotification(
          getSuccessNotification(
            t(PublicationsI18nKey.NotificationDeleteTitle, { entity: entityLabel }),
            t(PublicationsI18nKey.NotificationDeleteDescription, { entity: entityLabel, entityId: entity.requestName }),
          ),
        );
        router.push(ApplicationRoute.Publications);
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
    });
  }, [entity.path, entity.requestName, router, showNotification, t, view]);

  useEffect(() => {
    setKeys(getModalsTranslations(view, action));
  }, [view, action]);

  const approve = useCallback(() => {
    onApprove();
    setIsOpenApproveModal(false);
  }, [onApprove]);

  const decline = useCallback(() => {
    onDecline(declineReason);
    setIsOpenDeclineModal(false);
  }, [declineReason, onDecline]);

  const remove = useCallback(() => {
    onDelete();
    setIsOpenDeleteModal(false);
  }, [onDelete]);

  useEffect(() => {
    setContainerClassName(
      classNames(SELECT_ENTITY_HEADER_CLASS, (isTablet || isMobile) && SELECT_ENTITY_MOBILE_HEADER_CLASS),
    );
    setButtonsClassName(classNames((isTablet || isMobile) && SELECT_ENTITY_MOBILE_HEADER_BUTTONS_CLASS));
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

  const publishWarning = useMemo(() => {
    if (isAddAction(action) && !entity.rules?.length) {
      return (
        <div className="flex flex-col gap-2 px-6 py-4">
          <Notification
            type={NotificationType.SectionMessage}
            variant={NotificationVariant.Info}
            message={<span className="dial-small-text">{t(PublicationsI18nKey.PublishWarningTitle)}</span>}
          />
          <span className="dial-small-text text-secondary">{t(PublicationsI18nKey.PublishWarningDescription)}</span>
        </div>
      );
    }
    return null;
  }, [action, entity.rules?.length, t]);

  return (
    <>
      <div className={containerClassName}>
        {isReadOnlyAdmin ? (
          jsonConfiguration && !isOnlyDeleteAvailable && <JsonToggles {...jsonConfiguration} />
        ) : isChanged ? (
          <ChangedEntityButtons disableSave={isDisableSave} onDiscard={onStartDiscard} onSave={onTryToSave} />
        ) : (
          <div className="flex flex-row items-center w-full gap-x-4">
            {!isEditorEnabled && (
              <div className="flex-1 flex flex-row gap-x-4 justify-center">
                <div className="flex flex-row gap-3 w-full p-3 lg:p-0">
                  <RemoveButton
                    className={buttonsClassName}
                    label={t(ButtonsI18nKey.Delete)}
                    onClick={() => setIsOpenDeleteModal(true)}
                  />
                  {!isOnlyDeleteAvailable && (
                    <>
                      <OutlinedButton
                        className={buttonsClassName}
                        label={t(ButtonsI18nKey.Decline)}
                        disabled={!canDecide}
                        onClick={() => setIsOpenDeclineModal(true)}
                        iconBefore={<IconCircleX {...BASE_BUTTON_ICON_PROPS} />}
                      />
                      {isAddAction(action) && (
                        <PrimaryButton
                          className={classNames(buttonsClassName, approveButtonClassName)}
                          label={t(ButtonsI18nKey.Publish)}
                          disabled={!canDecide}
                          onClick={() => setIsOpenApproveModal(true)}
                          iconBefore={<IconWorldShare {...BASE_BUTTON_ICON_PROPS} />}
                        />
                      )}
                      {action === ActionType.DELETE && (
                        <PrimaryButton
                          className={classNames(buttonsClassName, approveButtonClassName)}
                          label={t(ButtonsI18nKey.Unpublish)}
                          disabled={!canDecide}
                          onClick={() => setIsOpenApproveModal(true)}
                          iconBefore={<IconWorldOff {...BASE_BUTTON_ICON_PROPS} />}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
            {jsonConfiguration && !isOnlyDeleteAvailable && <JsonToggles {...jsonConfiguration} />}
          </div>
        )}
      </div>
      {isDeleteModalOpen &&
        createPortal(
          <ConfirmationPopup
            open={isDeleteModalOpen}
            header={t(DeleteI18nKey.Title, { entity: t(PublicationsI18nKey.Publication) })}
            onConfirm={remove}
            onClose={() => {
              setIsOpenDeleteModal(false);
            }}
            confirmLabel={t(ButtonsI18nKey.Delete)}
            description={t(DeleteI18nKey.Confirming, { entity: t(PublicationsI18nKey.Publication) })}
          />,

          document.body,
        )}
      {isApproveModalOpen &&
        createPortal(
          <ConfirmationPopup
            open={isApproveModalOpen}
            header={t(keys.ApproveModalTitle)}
            onConfirm={approve}
            onClose={() => {
              setIsOpenApproveModal(false);
            }}
            confirmClassName={approveButtonClassName}
            confirmLabel={t(isAddAction(action) ? ButtonsI18nKey.Publish : ButtonsI18nKey.Unpublish)}
            description={t(keys.ApproveDescription)}
          >
            {publishWarning}
          </ConfirmationPopup>,
          document.body,
        )}
      {isDeclineModalOpen &&
        createPortal(
          <ConfirmationPopup
            open={isDeclineModalOpen}
            header={t(keys.DeclineModalTitle)}
            onConfirm={decline}
            disableConfirmButton={!!declineErrorMessage}
            onClose={() => {
              setIsOpenDeclineModal(false);
            }}
            confirmLabel={t(ButtonsI18nKey.Decline)}
          >
            <div className="px-6">
              <Textarea
                id="reason"
                labelProps={{ label: t(PublicationsI18nKey.DeclineReason) }}
                placeholder={t(PublicationsI18nKey.DeclineReasonPlaceholder)}
                value={declineReason}
                onChange={setDeclineReason}
                invalid={!!declineErrorMessage}
                error={declineErrorMessage}
              />
            </div>
          </ConfirmationPopup>,
          document.body,
        )}
    </>
  );
};

export default PublicationsButtonsWrapper;
