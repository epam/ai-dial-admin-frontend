'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { ConfirmationPopup } from '@epam/ai-dial-ui-kit';
import { useRouter } from 'next/navigation';

import {
  getDatasetByName,
  removeDataset,
  transitionVisibility,
  updateDataset,
  updateTestCases,
} from '@/src/app/[lang]/datasets/actions';
import { DatasetTestCasesActions } from '@/src/components/Datasets/TestCases/TestCasesList';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { DatasetsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { Dataset, DatasetVisibility, DatasetVisibilityTransition } from '@/src/models/evaluation/dataset';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getPrepareNotification, getSuccessNotification } from '@/src/utils/notification';
import { EntityViewTab, getDatasetTabs } from '@/src/utils/tabs/utils';
import { ENTITY_VIEW_CLASS_NAME, DETAIL_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import DatasetTabsContent from './TabsContent';

interface Props {
  originalDataset: Dataset;
  etag: string;
  isSchemaReadOnly?: boolean;
}

const DatasetView: FC<Props> = ({ originalDataset, etag: initialEtag, isSchemaReadOnly = false }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification, removeNotification } = useNotification();

  const testCasesActionsRef = useRef<DatasetTestCasesActions | null>(null);
  const savedDatasetRef = useRef(originalDataset);
  const isAwaitingRefreshRef = useRef(false);
  const tabs = getDatasetTabs(t);

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedDataset, setSelectedDataset] = useState(structuredClone(originalDataset));
  // What was last persisted. Runs ahead of `originalDataset` between a save and the router.refresh() that reloads it.
  const [savedDataset, setSavedDataset] = useState(originalDataset);
  const [isChanged, setIsChanged] = useState(false);
  const [hasTestCaseChanges, setHasTestCaseChanges] = useState(false);
  const [isSkipRefresh, setIsSkipRefresh] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);
  const [etag, setEtag] = useState(initialEtag);
  const [isMakePublicOpen, setIsMakePublicOpen] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [nameExistsError, setNameExistsError] = useState<string>();

  // A lock that appears while the editor is already open (a suite bound elsewhere) must not strand the user in it.
  const isJsonEditorShown = isEditorEnabled && !isSchemaReadOnly;

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled: isJsonEditorShown,
      isEditorDisabled: isSchemaReadOnly,
      onToggleEditor: () => {
        setIsEditorEnabled((prev) => !prev);
      },
    }),
    [isJsonEditorShown, isSchemaReadOnly],
  );

  useEffect(() => {
    setIsChanged(!isEqualSkippingUndefined(savedDataset, selectedDataset) || hasTestCaseChanges);
    setNameExistsError(undefined);
  }, [savedDataset, selectedDataset, hasTestCaseChanges]);

  useEffect(() => {
    const isReloadAfterSave = isAwaitingRefreshRef.current;
    isAwaitingRefreshRef.current = false;
    const lastSaved = savedDatasetRef.current;

    savedDatasetRef.current = originalDataset;
    setSavedDataset(originalDataset);
    // Edits made while the reload was in flight are kept rather than overwritten by the reloaded copy.
    setSelectedDataset((current) =>
      isReloadAfterSave && !isEqualSkippingUndefined(current, lastSaved) ? current : structuredClone(originalDataset),
    );
    // The grid must pick up the freshly cloned rows, or its stale row objects no longer match the schema.
    setIsSkipRefresh(false);
  }, [originalDataset]);

  useEffect(() => {
    setEtag(initialEtag);
  }, [initialEtag]);

  const onDiscard = useCallback(() => {
    setSelectedDataset(structuredClone(savedDataset));
    setHasTestCaseChanges(false);
    setIsSkipRefresh(false);
    setDiscardKey((prev) => prev + 1);
    testCasesActionsRef.current?.clearDirtyAndRefresh();
  }, [savedDataset]);

  const onSave = useCallback(() => {
    const savedSnapshot = structuredClone(selectedDataset);
    let prepareNotificationId: string | undefined;

    const dismissPrepareNotification = () => {
      if (prepareNotificationId) {
        removeNotification(prepareNotificationId);
        prepareNotificationId = undefined;
      }
    };

    const handleError = (header: string | undefined, message: string | undefined, requestId?: string) => {
      dismissPrepareNotification();
      showNotification(getErrorNotification(header, message, requestId));
      router.refresh();
    };

    const showSuccessAndRefresh = () => {
      dismissPrepareNotification();
      savedDatasetRef.current = savedSnapshot;
      isAwaitingRefreshRef.current = true;
      setSavedDataset(savedSnapshot);
      showNotification(
        getSuccessNotification(
          getUpdateNotificationTitle(ApplicationRoute.Datasets, t),
          getUpdateNotificationDescription(ApplicationRoute.Datasets, selectedDataset.id, t),
        ),
      );
      router.refresh();
    };

    const performUpdate = () => {
      updateDataset(selectedDataset, etag).then((datasetRes) => {
        if (!datasetRes.success) {
          handleError(datasetRes.errorHeader, datasetRes.errorMessage, datasetRes.requestId);
          return;
        }

        if (datasetRes.etag) {
          setEtag(datasetRes.etag);
        }

        const schemaChanged =
          JSON.stringify(selectedDataset.testCaseSchema) !== JSON.stringify(savedDataset.testCaseSchema);

        if (schemaChanged) {
          prepareNotificationId = showNotification(getPrepareNotification(t(DatasetsI18nKey.RevalidatingTestCases)));
        }

        const dirtyTestCases = testCasesActionsRef.current?.getDirtyTestCases() ?? [];

        if (dirtyTestCases.length > 0 && selectedDataset.id) {
          updateTestCases(selectedDataset.id, dirtyTestCases).then((testCasesRes) => {
            if (!testCasesRes.success) {
              handleError(testCasesRes.errorHeader, testCasesRes.errorMessage, testCasesRes.requestId);
              return;
            }
            testCasesActionsRef.current?.clearDirtyAndRefresh(selectedDataset.testCaseSchema);
            setHasTestCaseChanges(false);
            showSuccessAndRefresh();
          });
        } else {
          testCasesActionsRef.current?.clearDirtyAndRefresh(selectedDataset.testCaseSchema);
          setHasTestCaseChanges(false);
          showSuccessAndRefresh();
        }
      });
    };

    const isNameUnchanged = selectedDataset.name === savedDataset.name;

    if (isNameUnchanged) {
      performUpdate();
      return;
    }

    getDatasetByName(selectedDataset.name!).then((res) => {
      if (res && res.content?.length > 0) {
        setNameExistsError(t(ErrorI18nKey.DisplayNameExists));
      } else {
        performUpdate();
      }
    });
  }, [selectedDataset, etag, savedDataset, showNotification, removeNotification, t, router]);

  const onChangeDataset = useCallback((dataset: Dataset, skipRefresh = false) => {
    setSelectedDataset(dataset);
    setIsSkipRefresh(skipRefresh);
  }, []);

  const isPublic = selectedDataset.visibility === DatasetVisibility.PUBLIC;

  const onTransitionVisibility = useCallback(
    (targetVisibility: DatasetVisibility) => {
      const body: DatasetVisibilityTransition = { visibility: targetVisibility };
      transitionVisibility(selectedDataset.id as string, body).then((res) => {
        if (res.success) {
          showNotification(getSuccessNotification(t(DatasetsI18nKey.MakePublicSuccess)));
          router.refresh();
        } else {
          showNotification(getErrorNotification(t(DatasetsI18nKey.MakePublicFailed), res.errorMessage, res.requestId));
        }
      });
      setIsMakePublicOpen(false);
    },
    [selectedDataset.id, showNotification, t, router],
  );

  return (
    <>
      <div className={ENTITY_VIEW_CLASS_NAME}>
        <SimpleEntityHeader
          view={ApplicationRoute.Datasets}
          entity={selectedDataset}
          isChanged={isChanged}
          onDiscard={onDiscard}
          onSave={onSave}
          tabs={tabs}
          jsonConfiguration={jsonConfiguration}
          activeTab={activeTab}
          onChangeActiveTab={setActiveTab}
          onRemove={removeDataset}
          hasValidityBadge={false}
        >
          {!isPublic && (
            <HeaderActions
              actions={[
                {
                  id: 'make-public',
                  label: t(DatasetsI18nKey.MakePublic),
                  onClick: () => setIsMakePublicOpen(true),
                },
              ]}
            />
          )}
        </SimpleEntityHeader>

        <div className={DETAIL_VIEW_SCROLL_CLASS_NAME}>
          {isJsonEditorShown ? (
            <EntityJsonEditor
              key={discardKey}
              entity={selectedDataset}
              setSelectedEntity={setSelectedDataset}
              setIsChanged={setIsChanged}
            />
          ) : (
            <DatasetTabsContent
              key={discardKey}
              testCasesActionsRef={testCasesActionsRef}
              onTestCaseDirtyChange={setHasTestCaseChanges}
              isSkipRefresh={isSkipRefresh}
              isSchemaReadOnly={isSchemaReadOnly}
              activeTab={activeTab}
              selectedDataset={selectedDataset}
              savedSchema={originalDataset.testCaseSchema}
              onChange={onChangeDataset}
              nameExistsError={nameExistsError}
            />
          )}
        </div>
      </div>

      {isMakePublicOpen &&
        createPortal(
          <ConfirmationPopup
            open={isMakePublicOpen}
            header={t(DatasetsI18nKey.MakePublicConfirmTitle)}
            description={t(DatasetsI18nKey.MakePublicConfirmDescription)}
            onConfirm={() => onTransitionVisibility(DatasetVisibility.PUBLIC)}
            onClose={() => setIsMakePublicOpen(false)}
            confirmLabel={t(DatasetsI18nKey.MakePublic)}
          />,
          document.body,
        )}
    </>
  );
};

export default DatasetView;
