'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { movePrompts, removePrompt, updatePrompt } from '@/src/app/[lang]/prompts/actions';
import { getEntityForUpdate, getIsNeedToMove } from '@/src/components/Assets/utils';
import AssetHeader from '@/src/components/EntityHeaderControls/AssetHeader';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { ROOT_FOLDER } from '@/src/constants/file';
import { usePromptFolder } from '@/src/context/assets/PromptFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { DialPrompt } from '@/src/models/dial/prompt';
import { useEntityReadOnlyAt } from '@/src/hooks/use-entity-read-only-at';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { changePath, removeTrailingSlash } from '@/src/utils/files/path';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { EntityViewTab, getTabsForAsset } from '@/src/utils/tabs/utils';
import { addTrailingSlash } from '@/src/utils/url';
import { ENTITY_VIEW_CLASS_NAME, ENTITY_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import TabsContent from './TabsContent';

interface Props {
  originalPrompt: DialPrompt;
  etag?: string;
}

const PromptView: FC<Props> = ({ originalPrompt, etag }) => {
  const t = useI18n();
  const tabs = getTabsForAsset(t, ApplicationRoute.Prompts);
  const router = useRouter();
  const { fetchFiles } = usePromptFolder();
  const { showNotification } = useNotification();
  const getReqRef = useRef(useProtectedRequest());
  useEntityReadOnlyAt(ApplicationRoute.Prompts, originalPrompt.folderId || originalPrompt._metadata?.folderId);

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedPrompt, setSelectedPrompt] = useState(structuredClone(originalPrompt));
  const [isChanged, setIsChanged] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);

  const [discardKey, setDiscardKey] = useState(0);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
    }),
    [isEditorEnabled],
  );

  useEffect(() => {
    setSelectedPrompt(structuredClone(originalPrompt));
  }, [originalPrompt]);

  useEffect(() => {
    if (Object.keys(selectedPrompt).length && originalPrompt) {
      setIsChanged(!isEqualSkippingUndefined(originalPrompt, selectedPrompt));
    }
  }, [selectedPrompt, originalPrompt]);

  const onDiscard = useCallback(() => {
    setSelectedPrompt(structuredClone(originalPrompt));
    setDiscardKey((prev) => prev + 1);
  }, [originalPrompt]);

  const onSave = useCallback(() => {
    const isNeedToMove = getIsNeedToMove(selectedPrompt, originalPrompt);
    const updatedEntity = getEntityForUpdate(selectedPrompt, originalPrompt);
    getReqRef.current(updatePrompt, updatedEntity, etag).then((res) => {
      if (res.success) {
        showNotification(
          getSuccessNotification(
            getUpdateNotificationTitle(ApplicationRoute.Prompts, t),
            getUpdateNotificationDescription(ApplicationRoute.Prompts, updatedEntity.name, t),
          ),
        );
        if (isNeedToMove) {
          // A prompt is a single stored resource — move just its own path (no same-name
          // sibling versions to carry along).
          const path = updatedEntity?._metadata?.path || '';
          movePrompts([path], removeTrailingSlash(selectedPrompt.folderId)).then(() => {
            fetchFiles(addTrailingSlash(ROOT_FOLDER), true);
            router.push(
              getUrnForEntity(ApplicationRoute.Prompts, {
                name: updatedEntity.name,
                path: changePath(path, removeTrailingSlash(selectedPrompt.folderId)),
              }),
            );
          });
        } else {
          fetchFiles(updatedEntity.folderId || updatedEntity._metadata?.folderId || '');
          router.push(getUrnForEntity(ApplicationRoute.Prompts, updatedEntity));
        }
        router.refresh();
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
    });
  }, [selectedPrompt, originalPrompt, etag, showNotification, t, router, fetchFiles]);

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <AssetHeader
        etag={etag}
        view={ApplicationRoute.Prompts}
        entity={selectedPrompt}
        isChanged={isChanged}
        onDiscard={onDiscard}
        onSave={onSave}
        tabs={tabs}
        jsonConfiguration={jsonConfiguration}
        activeTab={activeTab}
        onChangeActiveTab={setActiveTab}
        onRemove={removePrompt}
        getAssetContext={usePromptFolder}
      />

      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedPrompt}
            setSelectedEntity={setSelectedPrompt}
            setIsChanged={setIsChanged}
          />
        ) : (
          <TabsContent activeTab={activeTab} onChangePrompt={setSelectedPrompt} selectedPrompt={selectedPrompt} />
        )}
      </div>
    </div>
  );
};

export default PromptView;
