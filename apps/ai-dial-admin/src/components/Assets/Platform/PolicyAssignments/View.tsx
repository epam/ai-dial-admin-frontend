'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { removePolicyAssignment, updatePolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import {
  PolicyAssignmentEntity,
  PolicyAssignmentEtags,
  PolicyDraft,
} from '@/src/components/Assets/Platform/PolicyAssignments/models';
import JsonPanes from '@/src/components/Assets/Platform/PolicyJson/JsonPanes';
import JsonRecordPane from '@/src/components/Assets/Platform/PolicyJson/JsonRecordPane';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import { ENTITY_VIEW_CLASS_NAME, ENTITY_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import { PolicyJsonI18nKey } from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { usePolicyAssignmentsFolder } from '@/src/context/assets/PolicyAssignmentsFolderContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { usePolicyJsonEditor } from '@/src/hooks/use-policy-json-editor';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { isDeploymentsValid } from '@/src/utils/policies/deployments';
import { fromAssignmentText, toAssignmentRecord } from '@/src/utils/policies/pair-json';
import { fromPolicyText, policyToWire } from '@/src/utils/policies/policy-json';
import { areLimitsValid } from '@/src/utils/policies/limits';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';
import { isSubjectValid } from '@/src/components/Common/SubjectControl/utils';
import { getExpiresAtError } from '@/src/utils/policies/validation';
import TabsContent from './TabsContent';

const ROUTE = ApplicationRoute.PlatformPolicyAssignments;

interface Props {
  etags: PolicyAssignmentEtags;
  originalEntity: PolicyAssignmentEntity;
}

const PolicyAssignmentAssetView: FC<Props> = ({ etags, originalEntity }) => {
  const t = useI18n();
  const router = useRouter();
  const { fetchFiles, filePath } = usePolicyAssignmentsFolder();
  const { featureFlags } = useAppContext();
  const isPolicyJsonEnabled = featureFlags.policyJsonEditorEnabled;
  const { showNotification } = useNotification();
  const { dispatch } = useSaveValidationContext();
  const getReqRef = useRef(useProtectedRequest());

  const [selectedEntity, setSelectedEntity] = useState(() => structuredClone(originalEntity));
  const [isChanged, setIsChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
    }),
    [isEditorEnabled],
  );
  const assignmentJson = usePolicyJsonEditor<PolicyAssignmentEntity>({
    field: 'assignmentJson',
    isEnabled: isEditorEnabled,
    resetKey: discardKey,
    getText: () => JSON.stringify(toAssignmentRecord(selectedEntity), null, 4),
    parse: (text) => fromAssignmentText(text, selectedEntity),
    onApply: setSelectedEntity,
  });
  const policyJson = usePolicyJsonEditor<PolicyDraft>({
    field: 'policyJson',
    isEnabled: isEditorEnabled,
    resetKey: discardKey,
    getText: () => JSON.stringify(policyToWire(selectedEntity), null, 4),
    parse: (text) => fromPolicyText(text, selectedEntity),
    onApply: (draft) => setSelectedEntity((prev) => ({ ...prev, ...draft })),
  });

  // The header derives the record path from the folder, which for this entity is the cost object it was loaded under.
  const headerEntity = useMemo(
    () => ({ name: originalEntity.name, folderId: `${originalEntity.costObject}/` }),
    [originalEntity.name, originalEntity.costObject],
  );

  useEffect(() => {
    setSelectedEntity(structuredClone(originalEntity));
  }, [originalEntity]);

  useEffect(() => {
    setIsChanged(!isEqualSkippingUndefined(originalEntity, selectedEntity));
  }, [selectedEntity, originalEntity]);

  useEffect(() => {
    dispatch({
      type: ValidationActionType.SetField,
      field: 'assignment',
      isValid:
        !!selectedEntity.costObject &&
        isPolicyPathElementValid(selectedEntity.costObject) &&
        areLimitsValid(selectedEntity.limits) &&
        isSubjectValid(selectedEntity.subject) &&
        isDeploymentsValid(selectedEntity.deployments) &&
        !getExpiresAtError(selectedEntity.expiresAt),
    });
  }, [dispatch, selectedEntity]);

  const onDiscard = useCallback(() => {
    setSelectedEntity(structuredClone(originalEntity));
    setDiscardKey((prev) => prev + 1);
  }, [originalEntity]);

  const onSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await getReqRef.current(updatePolicyAssignment, originalEntity, selectedEntity, etags);
      if (!res.success) {
        showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        return;
      }
      showNotification(
        getSuccessNotification(
          getUpdateNotificationTitle(ROUTE, t),
          getUpdateNotificationDescription(ROUTE, selectedEntity.name, t),
        ),
      );
      fetchFiles(filePath);
      if (selectedEntity.costObject === originalEntity.costObject) {
        router.refresh();
      } else {
        // A new cost object is a new path, so the page for the old one no longer exists.
        router.push(getUrnForEntity(ROUTE, { name: selectedEntity.name, folderId: `${selectedEntity.costObject}/` }));
      }
    } finally {
      setIsSaving(false);
    }
  }, [originalEntity, selectedEntity, etags, showNotification, t, fetchFiles, filePath, router]);

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SimpleEntityHeader
        view={ROUTE}
        entity={headerEntity}
        etag={etags.assignment}
        isChanged={isChanged}
        isSaving={isSaving}
        onDiscard={onDiscard}
        onSave={onSave}
        jsonConfiguration={isPolicyJsonEnabled ? jsonConfiguration : undefined}
        onRemove={removePolicyAssignment}
        getAssetContext={usePolicyAssignmentsFolder}
        hasValidityBadge={false}
      />

      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled ? (
          <JsonPanes
            startTitle={t(PolicyJsonI18nKey.AssignmentTitle)}
            start={<JsonRecordPane json={assignmentJson} entity={selectedEntity} />}
            endTitle={t(PolicyJsonI18nKey.PolicyTitle)}
            end={
              <JsonRecordPane
                json={policyJson}
                entity={selectedEntity}
                isReadonly={selectedEntity.isPolicyShared}
                isValuesCheckShown={false}
              />
            }
          />
        ) : (
          <TabsContent entity={selectedEntity} loadedSharing={originalEntity.sharing} onChange={setSelectedEntity} />
        )}
      </div>
    </div>
  );
};

export default PolicyAssignmentAssetView;
