'use client';

import { PrimaryButton } from '@epam/ai-dial-ui-kit';
import { IconRefresh } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { removeKey, rotateKey, updateKey } from '@/src/app/[lang]/platform-keys/actions';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import {
  BASE_BUTTON_ICON_PROPS,
  ENTITY_VIEW_CLASS_NAME,
  ENTITY_VIEW_SCROLL_CLASS_NAME,
} from '@/src/constants/main-layout';
import { useKeysFolder } from '@/src/context/assets/KeysFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { KeyBudgetOptions, KeyBudgetUpdate, KeyPolicy, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { DialRole } from '@/src/models/dial/role';
import { ApplicationRoute } from '@/src/types/routes';
import {
  hasKeyPolicyChanged,
  isKeyBudgetDraftValid,
  isKeyBudgetRequired,
  isPerModel,
  toOriginalKeyPolicy,
} from '@/src/utils/keys/budget';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { EntityViewTab, getTabsForAsset } from '@/src/utils/tabs/utils';
import KeyRotateModal from './KeyRotateModal';
import TabsContent from './TabsContent';

interface Props {
  etag: string;
  originalKey: DialKeyResource;
  roles: DialRole[];
  budgetOptions: KeyBudgetOptions;
  /** The policy the key's budget names, as read with it; null when it could not be read. */
  originalPolicy?: KeyPolicy | null;
}

const KeyAssetView: FC<Props> = ({ etag, originalKey, roles, budgetOptions, originalPolicy }) => {
  const t = useI18n();
  const tabs = getTabsForAsset(t, ApplicationRoute.PlatformKeys);
  const router = useRouter();
  const { fetchFiles } = useKeysFolder();
  const { showNotification } = useNotification();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { dispatch } = useSaveValidationContext();
  const getReqRef = useRef(useProtectedRequest());

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedKey, setSelectedKey] = useState(structuredClone(originalKey));
  const [isChanged, setIsChanged] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);
  const [isRotateModalOpen, setIsRotateModalOpen] = useState(false);
  const [shouldCopyCounters, setShouldCopyCounters] = useState(false);
  const storedPolicy = useMemo(
    () => toOriginalKeyPolicy(originalKey.budget, originalPolicy),
    [originalKey.budget, originalPolicy],
  );
  const [policy, setPolicy] = useState<KeyPolicyDraft | undefined>(() => structuredClone(storedPolicy?.draft));

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
    }),
    [isEditorEnabled],
  );

  useEffect(() => {
    setSelectedKey(structuredClone(originalKey));
    setPolicy(structuredClone(storedPolicy?.draft));
  }, [originalKey, storedPolicy]);

  // Kept here, not in the tab, so a key that needs a budget cannot be saved from another tab either.
  const isBudgetRequired = isKeyBudgetRequired(budgetOptions.mode);
  const keyName = selectedKey.name ?? selectedKey._metadata?.name ?? '';
  useEffect(() => {
    dispatch({
      type: ValidationActionType.SetField,
      field: 'budget',
      isValid: isKeyBudgetDraftValid(policy, keyName, isBudgetRequired),
    });
  }, [dispatch, policy, keyName, isBudgetRequired]);

  const isPolicyChanged = hasKeyPolicyChanged(storedPolicy?.draft, policy);

  useEffect(() => {
    if (Object.keys(selectedKey).length && originalKey) {
      setIsChanged(!isEqualSkippingUndefined(originalKey, selectedKey));
    }
  }, [selectedKey, originalKey]);

  const onDiscard = useCallback(() => {
    setSelectedKey(structuredClone(originalKey));
    setPolicy(structuredClone(storedPolicy?.draft));
    setShouldCopyCounters(false);
    setDiscardKey((prev) => prev + 1);
  }, [originalKey, storedPolicy]);

  const onSave = useCallback(() => {
    // A budget typed into the JSON editor is the user's own word: the key is then written as it stands.
    const isBudgetEditedAsJson = !isEqualSkippingUndefined(originalKey.budget ?? {}, selectedKey.budget ?? {});
    const budget: KeyBudgetUpdate | undefined = isBudgetEditedAsJson
      ? undefined
      : {
          originalBudget: originalKey.budget,
          originalPolicy: storedPolicy,
          draft: policy,
          isKeyChanged: !isEqualSkippingUndefined(originalKey, selectedKey),
        };
    // Core refuses the copy for a budget kept per model, and the tab shows the box off then.
    const isCopyAsked = shouldCopyCounters && !!policy && !isPerModel(policy);

    getReqRef.current(updateKey, selectedKey, etag, { shouldCopyCounters: isCopyAsked, budget }).then((res) => {
      if (res.success) {
        setShouldCopyCounters(false);
        showNotification(
          getSuccessNotification(
            getUpdateNotificationTitle(ApplicationRoute.PlatformKeys, t),
            getUpdateNotificationDescription(
              ApplicationRoute.PlatformKeys,
              selectedKey.name ?? selectedKey._metadata?.name,
              t,
            ),
          ),
        );
        fetchFiles(selectedKey._metadata?.folderId ?? '');
        router.refresh();
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
    });
  }, [
    originalKey,
    selectedKey,
    storedPolicy,
    policy,
    etag,
    shouldCopyCounters,
    showNotification,
    t,
    router,
    fetchFiles,
  ]);

  const onRotate = useCallback(
    async (keyWithSecret: DialKeyResource, currentEtag: string) => {
      const res = await rotateKey(keyWithSecret, currentEtag);
      if (res.success) {
        fetchFiles(keyWithSecret._metadata?.folderId ?? '');
        router.refresh();
      } else {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
      }
      return res;
    },
    [fetchFiles, router, showNotification],
  );

  const rotateButton = !isReadOnlyAdmin && (
    <PrimaryButton
      label={t(ButtonsI18nKey.Rotate)}
      iconBefore={<IconRefresh {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
      onClick={() => setIsRotateModalOpen(true)}
    />
  );

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SimpleEntityHeader
        view={ApplicationRoute.PlatformKeys}
        entity={selectedKey}
        etag={etag}
        isChanged={isChanged || isPolicyChanged}
        onDiscard={onDiscard}
        onSave={onSave}
        tabs={tabs}
        jsonConfiguration={jsonConfiguration}
        activeTab={activeTab}
        onChangeActiveTab={setActiveTab}
        onRemove={removeKey}
        getAssetContext={useKeysFolder}
      >
        {rotateButton}
      </SimpleEntityHeader>

      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedKey}
            setSelectedEntity={setSelectedKey}
            setIsChanged={setIsChanged}
          />
        ) : (
          <TabsContent
            activeTab={activeTab}
            selectedKey={selectedKey}
            originalKey={originalKey}
            roles={roles}
            budgetOptions={budgetOptions}
            policy={policy}
            shouldCopyCounters={shouldCopyCounters}
            onChange={setSelectedKey}
            onChangePolicy={setPolicy}
            onChangeShouldCopyCounters={setShouldCopyCounters}
          />
        )}
      </div>

      <KeyRotateModal
        isOpen={isRotateModalOpen}
        asset={selectedKey}
        etag={etag}
        onRotate={onRotate}
        onClose={() => setIsRotateModalOpen(false)}
      />
    </div>
  );
};

export default KeyAssetView;
