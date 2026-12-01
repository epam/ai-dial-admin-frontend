'use client';

import { useCallback, useMemo, useRef, useState } from 'react';

import {
  ConfirmationPopupVariant,
  ConfirmationPopup,
  EllipsisTooltip,
  Select,
  PopupSize,
  ElementSize,
} from '@epam/ai-dial-ui-kit';
import { useRouter } from 'next/navigation';

import { removeTryoutResponseFromStorage } from '@/src/components/TestSuites/utils/tryout-storage';
import { ButtonsI18nKey, EntityFieldsI18nKey } from '@/src/constants/i18n';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { AssetListItem } from '@/src/models/dial/asset-list-item';
import { DialResource } from '@/src/models/dial/resource';
import { ServerActionResponse } from '@/src/models/server-action';
import { ApplicationRoute } from '@/src/types/routes';
import { getNameVersionFromAsset } from '@/src/utils/entities/versions';
import { DUAL_BUCKET_VIEWS, isPlatformBucketPath } from '@/src/utils/files/root-folder';
import { hasRelatedArtefacts, isAssetView, isVersionlessAssetView } from '@/src/utils/is-view';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getEntityPath } from '@/src/utils/open-in-new-tab';
import { AllVersionValue } from './constants';
import RelatedArtefacts from './RelatedArtefact';
import { getConfirmation, getNotificationDescription, getNotificationTitle, getTitle } from './utils';

interface Artefact {
  name?: string;
  displayName?: string;
  displayVersion?: string;
  version?: string;
  $id?: string;
  'dial:applicationTypeDisplayName'?: string;
  'dial:catalogDisplayName'?: string;
}
interface Props<T> {
  view: ApplicationRoute;
  entity?: T;
  existingVersions?: string[];
  isSelectedView?: boolean;
  etag?: string;
  onResetEntity?: () => void;
  onRemoveEntity: (entity: string) => Promise<ServerActionResponse>;
  onCloseModal: () => void;
  getAssetContext?: () => AssetsFolderContextReader<AssetListItem>;
}

const DeleteConfirmationModal = <T extends Artefact>({
  view,
  entity,
  existingVersions,
  etag,
  onRemoveEntity,
  onCloseModal,
  getAssetContext,
  isSelectedView,
  onResetEntity,
}: Props<T>) => {
  if (!entity) {
    return null;
  }
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  const folderContext = getAssetContext?.();
  const getReqRef = useRef(useProtectedRequest());
  const modalSize = hasRelatedArtefacts(view) ? PopupSize.Md : PopupSize.Sm;

  const isIndependentAsset = view === ApplicationRoute.AssetsApplications || view === ApplicationRoute.AssetsToolsets;
  const versionOptions = isIndependentAsset ? undefined : existingVersions;
  const [selectedVersion, setSelectedVersion] = useState(
    (entity as unknown as DialResource)?._metadata?.version || entity.version,
  );
  const [isRemoving, setIsRemoving] = useState(false);
  const isRemovingRef = useRef(false);

  const displayName = useMemo(() => {
    return entity.displayName || entity['dial:applicationTypeDisplayName'] || entity['dial:catalogDisplayName'];
  }, [entity]);

  const name = useMemo(() => {
    return entity.name;
  }, [entity]);

  const id = useMemo(() => {
    // App-runner assets carry `name` as the percent-encoded Core resource name, so `$id` is the only
    // readable identity for them.
    if (view === ApplicationRoute.PlatformAppRunners || view === ApplicationRoute.PlatformCatalogSchemas)
      return entity.$id || entity.name;
    return (entity as { id?: string }).id;
  }, [entity, view]);

  const showSuccessNotification = useCallback(
    (entityKey: string) => {
      // For a platform-bucket application/toolset, `entityKey` is the full storage path
      // (`platform/{name}`) the server action needs — Core has no lookup by bare name for these —
      // but the notification should show the plain name, matching every other platform entity's
      // flat, unversioned display (design.md's `platform-applications`/`platform-toolsets`).
      // An alias is flat in both buckets, so its public path (`public/{name}`) reads as the plain name too.
      const isNameDisplayed =
        view === ApplicationRoute.AssetsAliases ||
        (DUAL_BUCKET_VIEWS.includes(view) && isPlatformBucketPath(entityKey));
      const displayKey = isNameDisplayed ? entity?.name || entityKey : entityKey;
      showNotification(
        getSuccessNotification(getNotificationTitle(view, t), getNotificationDescription(view, displayKey, t)),
      );
    },
    [showNotification, t, view, entity],
  );

  const existingVersionOptions = useMemo(() => {
    if (!versionOptions) {
      return [];
    }

    return [
      {
        label: t(EntityFieldsI18nKey.allVersionsOption),
        value: AllVersionValue,
      },
      ...versionOptions.map((version) => ({ value: version, label: version })),
    ];
  }, [versionOptions, t]);

  const onConfirmRemoving = useCallback(async () => {
    if (isRemovingRef.current) {
      return;
    }
    isRemovingRef.current = true;
    setIsRemoving(true);

    let entityKeys: string[];

    if (isIndependentAsset || !selectedVersion) {
      entityKeys = [getEntityPath(view, entity, true)];
    } else {
      entityKeys =
        selectedVersion !== AllVersionValue
          ? [getEntityPath(view, entity, true, selectedVersion)]
          : existingVersions?.map((version) => getEntityPath(view, entity, true, version)) || [];
    }

    const promises = entityKeys.map((entityKey) => {
      // A `__` in a prompt/conversation name is part of the name — never split it to match a
      // version; the etag applies as-is. Versioned types keep the version-matched etag.
      let entityEtag = etag;
      if (
        !isIndependentAsset &&
        !isVersionlessAssetView(view) &&
        getNameVersionFromAsset(entityKey).version !== entity.version
      ) {
        entityEtag = undefined;
      }
      return getReqRef.current(onRemoveEntity, entityKey, entityEtag);
    });

    try {
      const resArr = await Promise.all(promises);
      let isAllSuccess = true;

      resArr.forEach((res, index) => {
        if (res.success) {
          showSuccessNotification(entityKeys[index]);
          if (view === ApplicationRoute.TestSuites && name) {
            removeTryoutResponseFromStorage(name);
          }
        } else {
          isAllSuccess = false;
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });

      if (isAllSuccess) {
        onCloseModal();
        onResetEntity?.();
        if (isAssetView(view)) {
          folderContext?.fetchFiles(folderContext?.filePath);
        }

        if (isSelectedView) {
          router.push(view);
        }
        router.refresh();
      } else {
        isRemovingRef.current = false;
        setIsRemoving(false);
      }
    } catch (error) {
      isRemovingRef.current = false;
      setIsRemoving(false);
      showNotification(getErrorNotification((error as Error).message));
    }
  }, [
    isIndependentAsset,
    selectedVersion,
    view,
    entity,
    existingVersions,
    etag,
    onRemoveEntity,
    showSuccessNotification,
    name,
    showNotification,
    onCloseModal,
    onResetEntity,
    isSelectedView,
    router,
    folderContext,
  ]);

  const onVersionChange = useCallback((value: string) => {
    setSelectedVersion(value);
  }, []);

  return (
    <ConfirmationPopup
      open={true}
      variant={ConfirmationPopupVariant.Danger}
      header={getTitle(view, t)}
      onConfirm={onConfirmRemoving}
      onClose={onCloseModal}
      size={modalSize}
      confirmLabel={t(ButtonsI18nKey.Delete)}
      isLoading={isRemoving}
    >
      <div className="flex flex-col gap-y-4 px-6 py-2 size-full">
        <span className="text-secondary dial-small-text">{getConfirmation(view, t)}</span>
        <div className="flex flex-col gap-y-2 bg-control-neutral-hover-muted rounded px-4 py-3">
          {name && (
            <div className="text-primary dial-small-text flex flex-row items-center gap-x-1">
              <span className="text-secondary">{t(EntityFieldsI18nKey.name)}:</span>
              <EllipsisTooltip text={name} />
            </div>
          )}
          {id && (
            <div className="text-primary dial-small-text flex flex-row items-center gap-x-1">
              <span className="text-secondary">{t(EntityFieldsI18nKey.id)}:</span>
              <EllipsisTooltip text={id} />
            </div>
          )}
          {displayName && (
            <div className="text-primary dial-small-text flex flex-row items-center gap-x-1">
              <span className="text-secondary">{t(EntityFieldsI18nKey.displayName)}:</span>
              <EllipsisTooltip text={displayName} />
            </div>
          )}
          {isIndependentAsset && selectedVersion && (
            <div className="text-primary dial-small-text flex flex-row items-center gap-x-1">
              <span className="text-secondary">{t(EntityFieldsI18nKey.version)}:</span>
              <EllipsisTooltip text={selectedVersion} />
            </div>
          )}
          {versionOptions && versionOptions.length > 0 ? (
            <div className="text-primary dial-small-text flex flex-row items-center gap-x-1">
              <span className="text-secondary">{t(EntityFieldsI18nKey.displayVersion)}:</span>
              <Select
                size={ElementSize.Small}
                options={existingVersionOptions}
                onChange={(value) => onVersionChange(value as string)}
                value={selectedVersion}
              />
            </div>
          ) : (
            entity.displayVersion && (
              <div className="text-primary dial-small-text">
                <span className="text-secondary">{t(EntityFieldsI18nKey.displayVersion)}:</span> {entity.displayVersion}
              </div>
            )
          )}
        </div>
        {hasRelatedArtefacts(view) && <RelatedArtefacts entity={entity} view={view} />}
      </div>
    </ConfirmationPopup>
  );
};

export default DeleteConfirmationModal;
