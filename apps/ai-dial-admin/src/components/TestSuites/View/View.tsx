'use client';

import { FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { IconPlayerPlay } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';

import { getDataset, updateDataset, updateTestCases } from '@/src/app/[lang]/datasets/actions';
import { removeTestSuite, runTestSuite, updateTestSuite } from '@/src/app/[lang]/test-suites/actions';
import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';
import HeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/HeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import { JsonConfiguration } from '@/src/components/EntityHeaderControls/models';
import SimpleEntityHeader from '@/src/components/EntityHeaderControls/SimpleHeader';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import RunModal from '@/src/components/TestSuites/Runs/RunModal';
import { TestCasesActions } from '@/src/components/TestSuites/TestCases/TestCasesList';
import TrendsPreviewRunsBadge from '@/src/components/TestSuites/Trends/TrendsPreviewRunsBadge';
import { omitSuiteValidity } from '@/src/components/TestSuites/utils/suite-validity';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { ButtonsI18nKey, TestSuitesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { Dataset } from '@/src/models/evaluation/dataset';
import { RunTestSuiteParams } from '@/src/models/evaluation/run';
import { TestSuite } from '@/src/models/evaluation/test-suite';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { EntityViewTab, getTestSuiteTabs } from '@/src/utils/tabs/utils';
import TabsContent from './TabsContent';

interface Props {
  originalTestSuite: TestSuite;
  etag: string;
}

const TestSuiteView: FC<Props> = ({ originalTestSuite, etag }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();

  const runRefreshRef = useRef<(() => void) | null>(null);
  const testCasesActionsRef = useRef<TestCasesActions | null>(null);
  const { featureFlags } = useAppContext();
  const tabs = getTestSuiteTabs(t, featureFlags);

  const [activeTab, setActiveTab] = useState(EntityViewTab.Properties);
  const [selectedTestSuite, setSelectedTestSuite] = useState(structuredClone(originalTestSuite));
  const [isChanged, setIsChanged] = useState(false);
  const [hasTestCaseChanges, setHasTestCaseChanges] = useState(false);
  const [trendsRunCount, setTrendsRunCount] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [isSkipRefresh, setIsSkipRefresh] = useState(false);
  const [discardKey, setDiscardKey] = useState(0);
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const [datasetEtag, setDatasetEtag] = useState(DEFAULT_ETAG);
  const [isSaving, setIsSaving] = useState(false);

  const isSavingRef = useRef(false);
  /** Stays true after save until router.refresh() delivers a new etag/entity — prevents stale-etag retries. */
  const awaitingRefreshRef = useRef(false);

  const jsonConfiguration = useMemo<JsonConfiguration>(
    () => ({
      isEditorEnabled,
      onToggleEditor: () => setIsEditorEnabled((prev) => !prev),
    }),
    [isEditorEnabled],
  );

  const loadDataset = useCallback(() => {
    if (originalTestSuite.datasetId) {
      getDataset(originalTestSuite.datasetId, DEFAULT_ETAG).then((res) => {
        if (res?.response) {
          setDataset(res.response as Dataset);
          setDatasetEtag(res.etag ?? DEFAULT_ETAG);
        }
      });
    }
  }, [originalTestSuite.datasetId]);

  useEffect(() => {
    // Metric mutations refresh valid/validationWarnings from the API without editing score config;
    // ignore those projections so Save/Discard stay tied to real suite edits.
    setIsChanged(
      !isEqualSkippingUndefined(omitSuiteValidity(originalTestSuite), omitSuiteValidity(selectedTestSuite)) ||
        hasTestCaseChanges,
    );
  }, [originalTestSuite, selectedTestSuite, hasTestCaseChanges]);

  useEffect(() => {
    setSelectedTestSuite(structuredClone(originalTestSuite));
  }, [originalTestSuite]);

  useEffect(() => {
    if (!awaitingRefreshRef.current) {
      return;
    }
    awaitingRefreshRef.current = false;
    isSavingRef.current = false;
    setIsSaving(false);
  }, [etag, originalTestSuite]);

  useEffect(() => {
    if (!originalTestSuite.datasetId) {
      setDataset(null);
      setDatasetEtag(DEFAULT_ETAG);
      return;
    }
    loadDataset();
  }, [loadDataset, originalTestSuite.datasetId]);

  const onChangeDataset = useCallback(
    (updatedDataset: Dataset, etag?: string) => {
      if (etag) {
        setDataset(updatedDataset);
        setDatasetEtag(etag);
        return;
      }
      updateDataset(updatedDataset, datasetEtag).then((res) => {
        if (!res.success) {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
          return;
        }
        loadDataset();
        router.refresh();
      });
    },
    [datasetEtag, showNotification, loadDataset, router],
  );

  const onDiscard = useCallback(() => {
    setSelectedTestSuite(structuredClone(originalTestSuite));
    setHasTestCaseChanges(false);
    setIsSkipRefresh(false);
    setDiscardKey((prev) => prev + 1);
    testCasesActionsRef.current?.clearDirtyAndRefresh();

    loadDataset();
  }, [loadDataset, originalTestSuite]);

  const onSave = useCallback(async () => {
    if (isSavingRef.current) {
      return;
    }
    isSavingRef.current = true;
    setIsSaving(true);

    const showSuccessAndRefresh = () => {
      showNotification(
        getSuccessNotification(
          getUpdateNotificationTitle(ApplicationRoute.TestSuites, t),
          getUpdateNotificationDescription(ApplicationRoute.TestSuites, selectedTestSuite.id, t),
        ),
      );
      awaitingRefreshRef.current = true;
      router.refresh();
    };

    const handleError = (header: string | undefined, message: string | undefined, requestId?: string) => {
      showNotification(getErrorNotification(header, message, requestId));
      awaitingRefreshRef.current = true;
      router.refresh();
    };

    try {
      const suiteRes = await updateTestSuite(selectedTestSuite, etag);
      if (!suiteRes.success) {
        handleError(suiteRes.errorHeader, suiteRes.errorMessage, suiteRes.requestId);
        return;
      }

      const dirtyTestCases = testCasesActionsRef.current?.getDirtyTestCases() ?? [];
      const datasetId = selectedTestSuite.datasetId;

      if (dirtyTestCases.length > 0 && datasetId) {
        const testCasesRes = await updateTestCases(datasetId, dirtyTestCases);
        if (!testCasesRes.success) {
          handleError(testCasesRes.errorHeader, testCasesRes.errorMessage, testCasesRes.requestId);
          return;
        }
      }
      testCasesActionsRef.current?.clearDirtyAndRefresh();
      setHasTestCaseChanges(false);

      showSuccessAndRefresh();
    } finally {
      if (!awaitingRefreshRef.current) {
        isSavingRef.current = false;
        setIsSaving(false);
      }
    }
  }, [selectedTestSuite, etag, showNotification, t, router]);

  const onStartRunTestSuite = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const onRun = useCallback(
    (params: RunTestSuiteParams) => {
      return runTestSuite(selectedTestSuite.id, params).then((res) => {
        if (res.success) {
          showNotification(
            getSuccessNotification(t(TestSuitesI18nKey.RunSuccess), t(TestSuitesI18nKey.RunSuccessDescription)),
          );
          setIsModalOpen(false);
          setTimeout(() => {
            runRefreshRef.current?.();
          }, 500);
        } else {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });
    },
    [selectedTestSuite.id, showNotification, t],
  );

  const onChangeTestSuite = useCallback(
    (testSuite: TestSuite, isSkipRefresh = false) => {
      setSelectedTestSuite(testSuite);
      setIsSkipRefresh(isSkipRefresh);
    },
    [setSelectedTestSuite, setIsSkipRefresh],
  );

  const onChangeActiveTab = useCallback((tab: EntityViewTab) => {
    setActiveTab(tab);
    if (tab !== EntityViewTab.Trends) {
      setTrendsRunCount(null);
    }
  }, []);

  const headerActions = useMemo<AdaptiveHeaderAction[]>(
    () => [
      {
        id: 'run',
        label: t(ButtonsI18nKey.Run),
        icon: <IconPlayerPlay {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
        onClick: onStartRunTestSuite,
        disabled: !selectedTestSuite.valid,
      },
    ],
    [t, onStartRunTestSuite, selectedTestSuite.valid],
  );

  return (
    <>
      <DetailPage
        header={
          <SimpleEntityHeader
            view={ApplicationRoute.TestSuites}
            entity={selectedTestSuite}
            isChanged={isChanged}
            isSaving={isSaving}
            onDiscard={onDiscard}
            onSave={onSave}
            tabs={tabs}
            jsonConfiguration={jsonConfiguration}
            activeTab={activeTab}
            onChangeActiveTab={onChangeActiveTab}
            onRemove={removeTestSuite}
            tabsTrailing={
              activeTab === EntityViewTab.Trends ? <TrendsPreviewRunsBadge runCount={trendsRunCount} /> : undefined
            }
          >
            <HeaderActions actions={headerActions} />
          </SimpleEntityHeader>
        }
      >
        {isEditorEnabled ? (
          <EntityJsonEditor
            key={discardKey}
            entity={selectedTestSuite}
            setSelectedEntity={setSelectedTestSuite}
            setIsChanged={setIsChanged}
          />
        ) : (
          <TabsContent
            key={discardKey}
            runRefreshRef={runRefreshRef}
            testCasesActionsRef={testCasesActionsRef}
            onTestCaseDirtyChange={setHasTestCaseChanges}
            isSkipRefresh={isSkipRefresh}
            activeTab={activeTab}
            selectedTestSuite={selectedTestSuite}
            originalTestSuite={originalTestSuite}
            onChange={onChangeTestSuite}
            dataset={dataset}
            onChangeDataset={onChangeDataset}
            suiteEtag={etag}
            onStartRun={onStartRunTestSuite}
            onTrendsRunCountChange={setTrendsRunCount}
          />
        )}
      </DetailPage>

      {isModalOpen &&
        createPortal(
          <RunModal
            selectedTestSuite={selectedTestSuite}
            isModalOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onRun={onRun}
          />,
          document.body,
        )}
    </>
  );
};

export default TestSuiteView;
