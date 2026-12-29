'use client';

import { IconRefresh } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { removeKey, rotateKey, updateKey } from '@/src/app/[lang]/platform-keys/actions';
import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';
import JsonPanes from '@/src/components/Assets/Platform/PolicyJson/JsonPanes';
import JsonRecordPane from '@/src/components/Assets/Platform/PolicyJson/JsonRecordPane';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { ButtonsI18nKey, PolicyJsonI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useKeysFolder } from '@/src/context/assets/KeysFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { usePolicyJsonEditor } from '@/src/hooks/use-policy-json-editor';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { KeyBudgetOptions, KeyBudgetUpdate, KeyPolicy, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { DialRole } from '@/src/models/dial/role';
import { ApplicationRoute } from '@/src/types/routes';
import { fromKeyText, KeyJsonState, toKeyRecord } from '@/src/utils/keys/budget-json';
import { fromPolicyText, policyToWire } from '@/src/utils/policies/policy-json';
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
  const { featureFlags } = useAppContext();
  const isPolicyJsonEnabled = featureFlags.policyJsonEditorEnabled;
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
  // Whether the document the editor opened with showed a budget: dropping a shown one is an error, not a switch-off.
  const wasBudgetShownRef = useRef(false);

  const onApplyKeyJson = useCallback(({ key, policy: nextPolicy }: KeyJsonState) => {
    setSelectedKey(key);
    setPolicy(nextPolicy);
  }, []);
  const keyJson = usePolicyJsonEditor<KeyJsonState>({
    field: 'keyJson',
    isEnabled: isEditorEnabled && isPolicyJsonEnabled,
    resetKey: discardKey,
    getText: () => {
      wasBudgetShownRef.current = !!policy;
      return JSON.stringify(toKeyRecord({ key: selectedKey, policy }), null, 4);
    },
    parse: (text) => fromKeyText(text, { key: selectedKey, policy }, wasBudgetShownRef.current),
    onApply: onApplyKeyJson,
  });
  const policyJson = usePolicyJsonEditor<KeyPolicyDraft>({
    field: 'policyJson',
    isEnabled: isEditorEnabled && isPolicyJsonEnabled && !!policy,
    resetKey: discardKey,
    getText: () => JSON.stringify(policy && policyToWire(policy), null, 4),
    parse: (text) => (policy ? fromPolicyText(text, policy) : { errors: [] }),
    onApply: setPolicy,
  });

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
    // A budget typed into the key's JSON is the user's own word: the key is then written as it stands. The policy
    // editor never edits `budget` of the key, so this holds only while that editor is off.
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

  const jsonView = isPolicyJsonEnabled ? (
    <JsonPanes
      startTitle={t(PolicyJsonI18nKey.KeyTitle)}
      start={<JsonRecordPane json={keyJson} entity={selectedKey} />}
      endTitle={t(PolicyJsonI18nKey.PolicyTitle)}
      end={policy && <JsonRecordPane json={policyJson} entity={policy} isValuesCheckShown={false} />}
    />
  ) : (
    <EntityJsonEditor
      key={discardKey}
      entity={selectedKey}
      setSelectedEntity={setSelectedKey}
      setIsChanged={setIsChanged}
    />
  );

  const headerActions = useMemo<AdaptiveHeaderAction[]>(
    () => [
      {
        id: 'rotate',
        label: t(ButtonsI18nKey.Rotate),
        icon: <IconRefresh {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
        onClick: () => setIsRotateModalOpen(true),
        appearance: 'primary',
      },
    ],
    [t],
  );

  const rotateButton = !isReadOnlyAdmin && <HeaderActions actions={headerActions} />;

  return (
    <DetailPage
      header={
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
      }
      modals={
        <KeyRotateModal
          isOpen={isRotateModalOpen}
          asset={selectedKey}
          etag={etag}
          onRotate={onRotate}
          onClose={() => setIsRotateModalOpen(false)}
        />
      }
    >
      {isEditorEnabled ? (
        jsonView
      ) : (
        <TabsContent
          discardKey={discardKey}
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
    </DetailPage>
  );
};

export default KeyAssetView;
