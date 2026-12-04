'use client';

import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { removePackage, updatePackage } from '@/src/app/[lang]/platform-inference-packages/actions';
import TabsContent from '@/src/components/Assets/Platform/InferencePackages/TabsContent';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { ENTITY_VIEW_CLASS_NAME, ENTITY_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import { useNotification } from '@/src/context/NotificationContext';
import { usePackagesFolder } from '@/src/context/assets/PackagesFolderContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useProtectedRequest } from '@/src/hooks/use-protected-request';
import { useI18n } from '@/src/locales/client';
import { DialPackageResource } from '@/src/models/dial/resource';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

const ROUTE = ApplicationRoute.PlatformInferencePackages;

/** The name is the identity and the metadata is Core's, so JSON edits cannot change either. */
const IGNORED_JSON_FIELDS: (keyof DialPackageResource)[] = ['name', '_metadata'];

interface Props {
  etag: string;
  originalEntity: DialPackageResource;
}

const InferencePackageView: FC<Props> = ({ etag, originalEntity }) => {
  const t = useI18n();
  const router = useRouter();
  const { fetchFiles, filePath } = usePackagesFolder();
  const { showNotification } = useNotification();
  const { dispatch } = useSaveValidationContext();
  const getReqRef = useRef(useProtectedRequest());

  const [selectedEntity, setSelectedEntity] = useState(() => structuredClone(originalEntity));
  const [isChanged, setIsChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({ isEditorEnabled, onToggleEditor: () => setIsEditorEnabled((prev) => !prev) }),
    [isEditorEnabled],
  );

  const headerEntity = useMemo(() => ({ name: originalEntity.name }), [originalEntity.name]);

  useEffect(() => {
    setSelectedEntity(structuredClone(originalEntity));
  }, [originalEntity]);

  useEffect(() => {
    setIsChanged(!isEqualSkippingUndefined(originalEntity, selectedEntity));
  }, [selectedEntity, originalEntity]);

  useEffect(() => {
    dispatch({
      type: ValidationActionType.SetField,
      field: 'package',
      isValid: Array.isArray(selectedEntity.deployments) && selectedEntity.deployments.length > 0,
    });
  }, [dispatch, selectedEntity]);

  const onDiscard = useCallback(() => {
    setSelectedEntity(structuredClone(originalEntity));
    setDiscardKey((prev) => prev + 1);
  }, [originalEntity]);

  const onSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await getReqRef.current(updatePackage, selectedEntity, etag);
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
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }, [selectedEntity, etag, showNotification, t, fetchFiles, filePath, router]);

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SimpleEntityHeader
        view={ROUTE}
        entity={headerEntity}
        etag={etag}
        isChanged={isChanged}
        isSaving={isSaving}
        onDiscard={onDiscard}
        onSave={onSave}
        jsonConfiguration={jsonConfiguration}
        onRemove={removePackage}
        getAssetContext={usePackagesFolder}
        hasValidityBadge={false}
      />

      <div className={ENTITY_VIEW_SCROLL_CLASS_NAME}>
        {isEditorEnabled ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedEntity}
            setSelectedEntity={setSelectedEntity}
            setIsChanged={setIsChanged}
            ignoredFields={IGNORED_JSON_FIELDS}
          />
        ) : (
          <TabsContent entity={selectedEntity} onChange={setSelectedEntity} />
        )}
      </div>
    </div>
  );
};

export default InferencePackageView;
