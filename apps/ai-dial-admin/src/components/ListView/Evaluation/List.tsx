'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { ColDef, GridApi, GridOptions, GridReadyEvent, IDatasource, IGetRowsParams } from 'ag-grid-community';
import { useRouter } from 'next/navigation';

import { cloneDataset } from '@/src/app/[lang]/datasets/actions';
import { cancelRun } from '@/src/app/[lang]/runs/actions';
import { duplicateTestSuite, runTestSuite } from '@/src/app/[lang]/test-suites/actions';
import { ModalType } from '@/src/components/EntityListView/Components/Modals';
import DeleteConfirmationModal from '@/src/components/EntityView/Modals/Delete/Delete';
import ListEntities from '@/src/components/ListView/List';
import RunCancelModal from '@/src/components/Runs/Cancel/RunCancelModal';
import { useCancellingRunsPoll } from '@/src/components/Runs/Cancel/useCancellingRunsPoll';
import ExportRunModal from '@/src/components/Runs/Export/ExportRunModal';
import { useCompareRunLauncher } from '@/src/components/Runs/Compare/useCompareRunLauncher';
import { RUN_STATUS_FILTER_COMPONENTS } from '@/src/components/Runs/List/run-status-filter-components';
import RunModal from '@/src/components/TestSuites/Runs/RunModal';
import { withColumnLink, withNameLink } from '@/src/components/Grid/columns/name-link-column';
import { ACTION_COLUMN, infiniteGridOptions, PAGE_SIZE } from '@/src/constants/ag-grid';
import {
  getCancelOperation,
  getCompareOperation,
  getDeleteOperation,
  getDuplicateOperation,
  getExportOperation,
  getOpenInNewTabOperation,
  getRunTestSuiteOperation,
} from '@/src/constants/grid-columns/actions';
import { TestSuitesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { Dataset } from '@/src/models/evaluation/dataset';
import { Run, RunStatus, RunTestSuiteParams } from '@/src/models/evaluation/run';
import { TestSuite } from '@/src/models/evaluation/test-suite';
import { EvaluationPageData, FilterDto, SortDto } from '@/src/models/request';
import { ServerActionResponse } from '@/src/models/server-action';
import { ApplicationRoute } from '@/src/types/routes';
import { getCreateNotificationDescription, getCreateNotificationTitle } from '@/src/utils/entities/create-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity, onOpenInNewTab } from '@/src/utils/open-in-new-tab';
import { getRequestFilters } from '@/src/utils/request/get-request-filters';
import { getRequestSorts } from '@/src/utils/request/get-request-sorts';
import { emptyDataTitleMap, listViewTitleMap, RUNS_LIST_STORAGE_KEY } from '../constants';
import DuplicateDataset from './DuplicateDataset';
import DuplicateTestSuite from './Duplicate';
import HeaderButtons from './Header';

const TEST_SUITE_ID_COL_ID = 'testSuiteId';

const getRunTestSuiteHref = (data: unknown) => {
  const testSuiteId = (data as Run | undefined)?.testSuiteId;
  return testSuiteId ? getUrnForEntity(ApplicationRoute.TestSuites, { id: testSuiteId }) : undefined;
};

interface Props<T> {
  route: ApplicationRoute;
  baseColumns: ColDef[];
  getData: (
    page: number,
    size: number,
    sorts: SortDto[],
    filters: FilterDto[],
  ) => Promise<EvaluationPageData<T> | null>;
  onCreateEntity?: (entity: T) => Promise<ServerActionResponse>;
  onRemoveEntity?: (entity: string) => Promise<ServerActionResponse>;
}

const EvaluationListView = <T extends object>({
  baseColumns,
  route,
  getData,
  onCreateEntity,
  onRemoveEntity,
}: Props<T>) => {
  const t = useI18n();
  const router = useRouter();
  const { openCompareRun, compareRunModal } = useCompareRunLauncher();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<ModalType>();
  const [currentEntity, setCurrentEntity] = useState<T | undefined>(undefined);
  const [gridApi, setGridApi] = useState<GridApi | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportRunId, setExportRunId] = useState<string | undefined>(undefined);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelRunEntity, setCancelRunEntity] = useState<Run | undefined>(undefined);
  const { showNotification } = useNotification();

  const isRunsList = route === ApplicationRoute.Runs;

  useCancellingRunsPoll(gridApi, isRunsList);

  const gridOptions: GridOptions = {
    ...infiniteGridOptions,
    ...(isRunsList ? { components: RUN_STATUS_FILTER_COMPONENTS } : {}),
  };

  const gridDataSource: IDatasource = useMemo(
    () => ({
      getRows: (params: IGetRowsParams) => {
        gridApi?.setGridOption('loading', true);
        const page = Math.floor(params.startRow / PAGE_SIZE);
        const sorts = getRequestSorts(params.sortModel);
        const filters = getRequestFilters(params.filterModel);

        getData(page, PAGE_SIZE, sorts, filters)
          .then((res) => {
            if (res == null || res.content.length === 0) {
              params.successCallback([], 0);
            } else {
              params.successCallback(res.content || [], res.totalElements);
            }
            gridApi?.setGridOption('loading', false);
          })
          .catch(() => {
            params.failCallback();
            gridApi?.setGridOption('loading', false);
          });
      },
    }),
    [gridApi, getData],
  );

  useEffect(() => {
    if (gridApi) {
      gridApi.setGridOption('datasource', gridDataSource);
    }
  }, [gridApi, gridDataSource]);

  const onModalClose = useCallback(() => {
    setIsModalOpen(false);
    setCurrentEntity(undefined);
    setModalType(undefined);
  }, []);

  const onModalOpen = useCallback(() => {
    setIsModalOpen(true);
  }, []);

  const onGridReady = useCallback(({ api }: GridReadyEvent) => {
    setGridApi(api);
  }, []);

  const onOpenInNewTabAction = useCallback(
    (entity?: T) => {
      onOpenInNewTab(route, entity);
    },
    [route],
  );

  const onCompareRun = useCallback(
    (entity?: T) => {
      openCompareRun(entity as Run | undefined);
    },
    [openCompareRun],
  );

  const onOpenModal = useCallback(
    (modalType: ModalType) => {
      onModalOpen();
      setModalType(modalType);
    },
    [onModalOpen],
  );

  const onOpenDuplicateModal = useCallback(
    (entity?: T) => {
      setCurrentEntity(entity);
      onOpenModal(ModalType.duplicate);
    },
    [onOpenModal],
  );

  const onOpenDeleteModal = useCallback(
    (entity?: T) => {
      setCurrentEntity(entity);
      onOpenModal(ModalType.delete);
    },
    [onOpenModal],
  );

  const onOpenRunTestSuiteModal = useCallback(
    (entity?: T) => {
      setCurrentEntity(entity);
      onOpenModal(ModalType.runTestSuite);
    },
    [onOpenModal],
  );

  const onOpenExportModal = useCallback((entity?: T) => {
    const id = (entity as { id?: string })?.id;
    if (id) {
      setExportRunId(id);
      setIsExportModalOpen(true);
    }
  }, []);

  const onCloseExportModal = useCallback(() => {
    setExportRunId(undefined);
    setIsExportModalOpen(false);
  }, []);

  const onOpenCancelModal = useCallback((entity?: T) => {
    setCancelRunEntity(entity as Run | undefined);
    setIsCancelModalOpen(true);
  }, []);

  const onCloseCancelModal = useCallback(() => {
    setCancelRunEntity(undefined);
    setIsCancelModalOpen(false);
  }, []);

  const onCancelRunSuccess = useCallback(() => {
    const id = cancelRunEntity?.id;
    if (!id || !gridApi) {
      return;
    }
    gridApi.forEachNode((node) => {
      if ((node.data as { id?: string } | undefined)?.id === id) {
        node.setData({ ...node.data, status: RunStatus.CANCELLING });
      }
    });
  }, [cancelRunEntity, gridApi]);

  const onRun = useCallback(
    (params: RunTestSuiteParams) => {
      return runTestSuite((currentEntity as TestSuite)?.id as string, params).then((res) => {
        if (res.success) {
          showNotification(
            getSuccessNotification(t(TestSuitesI18nKey.RunSuccess), t(TestSuitesI18nKey.RunSuccessDescription)),
          );
          onModalClose();
        } else {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });
    },
    [currentEntity, onModalClose, showNotification, t],
  );

  const onDuplicate = useCallback(
    (entity: TestSuite) => {
      duplicateTestSuite((currentEntity as TestSuite)?.id as string, entity).then((res) => {
        if (res.success) {
          showNotification(
            getSuccessNotification(
              getCreateNotificationTitle(route, t),
              getCreateNotificationDescription(route, res.response.suite.name, t),
            ),
          );
          router.push(getUrnForEntity(route, res.response.suite));
          router.refresh();
          onModalClose();
        } else {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });
    },
    [currentEntity, onModalClose, route, router, showNotification, t],
  );

  const onDuplicateDataset = useCallback(
    (entity: Pick<Dataset, 'name' | 'description'>) => {
      cloneDataset((currentEntity as Dataset).id!, entity).then((res) => {
        if (res.success) {
          showNotification(
            getSuccessNotification(
              getCreateNotificationTitle(route, t),
              getCreateNotificationDescription(route, res.response.name, t),
            ),
          );
          router.push(getUrnForEntity(route, res.response));
          router.refresh();
          onModalClose();
        } else {
          showNotification(getErrorNotification(res.errorHeader, res.errorMessage, res.requestId));
        }
      });
    },
    [currentEntity, onModalClose, route, router, showNotification, t],
  );

  const actionColumn = [getOpenInNewTabOperation(onOpenInNewTabAction)];

  if (route === ApplicationRoute.TestSuites) {
    actionColumn.push(
      ...[getRunTestSuiteOperation(onOpenRunTestSuiteModal), getDuplicateOperation(onOpenDuplicateModal)],
    );
  }

  if (route === ApplicationRoute.Datasets) {
    actionColumn.push(getDuplicateOperation(onOpenDuplicateModal));
  }

  if (isRunsList) {
    actionColumn.push(getExportOperation(onOpenExportModal, (_, node) => node.data?.status !== RunStatus.COMPLETED));
    actionColumn.push(getCompareOperation(onCompareRun, (_, node) => node.data?.status !== RunStatus.COMPLETED));
    actionColumn.push(getCancelOperation(onOpenCancelModal));
  }

  const getHref = useCallback((data: unknown) => getUrnForEntity(route, data), [route]);
  const linkedColumns = useMemo(() => {
    const columns = withNameLink(baseColumns, getHref, isRunsList ? 'testRunName' : 'name');
    return isRunsList ? withColumnLink(columns, TEST_SUITE_ID_COL_ID, getRunTestSuiteHref) : columns;
  }, [baseColumns, getHref, isRunsList]);
  const columnDefs = [...linkedColumns, ACTION_COLUMN([...actionColumn, getDeleteOperation(onOpenDeleteModal)], true)];

  return (
    <>
      <ListEntities
        isListingPage
        columnDefs={columnDefs}
        additionalGridOptions={gridOptions}
        listLabel={t(listViewTitleMap[route])}
        emptyDataProps={{ title: t(emptyDataTitleMap[route]) }}
        isEnableColumnPanel
        storageKey={isRunsList ? RUNS_LIST_STORAGE_KEY : route}
        onGridReady={onGridReady}
        getHref={getHref}
      >
        <HeaderButtons route={route} onCreateEntity={onCreateEntity} />
      </ListEntities>

      {isModalOpen &&
        modalType === ModalType.delete &&
        onRemoveEntity &&
        createPortal(
          <DeleteConfirmationModal
            entity={currentEntity}
            view={route}
            onCloseModal={onModalClose}
            onRemoveEntity={onRemoveEntity}
          />,
          document.body,
        )}

      {isModalOpen &&
        modalType === ModalType.runTestSuite &&
        createPortal(
          <RunModal
            isModalOpen={isModalOpen}
            onClose={onModalClose}
            selectedTestSuite={currentEntity as TestSuite}
            onRun={onRun}
          />,
          document.body,
        )}

      {isModalOpen &&
        modalType === ModalType.duplicate &&
        route === ApplicationRoute.TestSuites &&
        createPortal(
          <SaveValidationContextProvider>
            <DuplicateTestSuite
              isModalOpen={isModalOpen}
              onClose={onModalClose}
              onDuplicate={onDuplicate}
              entity={currentEntity as TestSuite}
            />
          </SaveValidationContextProvider>,
          document.body,
        )}

      {isModalOpen &&
        modalType === ModalType.duplicate &&
        route === ApplicationRoute.Datasets &&
        createPortal(
          <SaveValidationContextProvider>
            <DuplicateDataset
              isModalOpen={isModalOpen}
              onClose={onModalClose}
              onDuplicate={onDuplicateDataset}
              entity={currentEntity as Dataset}
            />
          </SaveValidationContextProvider>,
          document.body,
        )}

      {isExportModalOpen &&
        exportRunId &&
        createPortal(<ExportRunModal runId={exportRunId} onClose={onCloseExportModal} />, document.body)}
      {isCancelModalOpen &&
        cancelRunEntity &&
        createPortal(
          <RunCancelModal
            run={cancelRunEntity}
            onClose={onCloseCancelModal}
            onCancelRun={cancelRun}
            onSuccess={onCancelRunSuccess}
          />,
          document.body,
        )}
      {compareRunModal}
    </>
  );
};

export default EvaluationListView;
