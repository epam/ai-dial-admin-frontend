import { notificationMock } from '@/test-mocks/notification';
import { navigationMock } from '@/test-mocks/navigation';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { cancelRun, getRun } from '@/src/app/[lang]/runs/actions';
import { ActionMenuOperationI18nKey, RunsI18nKey } from '@/src/constants/i18n';
import { RUN_CANCEL_POLL_INTERVAL } from '@/src/constants/runs';
import { NotificationType } from '@/src/models/notification';
import { RunStatus } from '@/src/models/evaluation/run';
import { ApplicationRoute } from '@/src/types/routes';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import EvaluationListView from '../List';

const { refresh: routerRefresh } = navigationMock.router;
const { showNotification } = notificationMock;

vi.mock('@/src/app/[lang]/runs/actions', () => ({
  cancelRun: vi.fn(),
  getRun: vi.fn(),
}));

vi.mock('@/src/components/Runs/Compare/useCompareRunLauncher', () => ({
  useCompareRunLauncher: () => ({ openCompareRun: vi.fn(), compareRunModal: null }),
}));

vi.mock('@/src/components/Runs/Cancel/RunCancelModal', () => ({
  default: ({ onCancelRun, onSuccess }: any) => (
    <div role="dialog" aria-label="cancel-run-modal">
      <button
        type="button"
        onClick={() => {
          onCancelRun('run-running');
          onSuccess?.();
        }}
      >
        Confirm Cancel
      </button>
    </div>
  ),
}));

const nodeSetData = vi.fn();

const MOCK_ROWS = [
  { id: 'run-running', status: RunStatus.RUNNING },
  { id: 'run-pending', status: RunStatus.PENDING },
  { id: 'run-completed', status: RunStatus.COMPLETED },
  { id: 'run-cancelling', status: RunStatus.CANCELLING },
];

const mockGridApi = {
  setGridOption: vi.fn(),
  forEachNode: vi.fn((callback: (node: { data: (typeof MOCK_ROWS)[number]; setData: typeof nodeSetData }) => void) => {
    MOCK_ROWS.forEach((row) => callback({ data: row, setData: nodeSetData }));
  }),
};

const listProps: { columnDefs?: any; additionalGridOptions?: any; isListingPage?: boolean } = {};

vi.mock('@/src/components/ListView/List', () => ({
  default: ({ columnDefs, onGridReady, additionalGridOptions, isListingPage }: any) => {
    listProps.columnDefs = columnDefs;
    listProps.additionalGridOptions = additionalGridOptions;
    listProps.isListingPage = isListingPage;
    onGridReady?.({ api: mockGridApi });
    const actionCol = (columnDefs || []).find((col: any) => col.field === 'actionsColumn');
    const items = actionCol?.cellRendererParams?.items ?? [];

    return (
      <div role="grid" aria-label="evaluation-list">
        {MOCK_ROWS.map((row) => (
          <div key={row.id} role="row">
            {items
              .filter((item: any) => !item.hidden?.(null, { data: row }))
              .map((item: any) => (
                <button key={item.id} type="button" onClick={() => item.onClick(row)}>
                  {item.label}:{row.id}
                </button>
              ))}
          </div>
        ))}
      </div>
    );
  },
}));

const noopGetData = vi.fn().mockResolvedValue({ content: [], totalElements: 0 });

describe('EvaluationListView', () => {
  test('shows the Stop action for running and pending rows when route is Runs', () => {
    render(<EvaluationListView route={ApplicationRoute.Runs} baseColumns={[]} getData={noopGetData} />);

    expect(listProps.isListingPage).toBe(true);

    expect(screen.getByRole('button', { name: `${ActionMenuOperationI18nKey.Stop}:run-running` })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `${ActionMenuOperationI18nKey.Stop}:run-pending` })).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: `${ActionMenuOperationI18nKey.Stop}:run-completed` }),
    ).not.toBeInTheDocument();
  });

  test('does not show the Stop action for a non-Runs route', () => {
    render(<EvaluationListView route={ApplicationRoute.TestSuites} baseColumns={[]} getData={noopGetData} />);

    expect(
      screen.queryByRole('button', { name: `${ActionMenuOperationI18nKey.Stop}:run-running` }),
    ).not.toBeInTheDocument();
  });

  test('opens the confirmation modal instead of cancelling immediately', () => {
    render(<EvaluationListView route={ApplicationRoute.Runs} baseColumns={[]} getData={noopGetData} />);

    expect(screen.queryByRole('dialog', { name: 'cancel-run-modal' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: `${ActionMenuOperationI18nKey.Stop}:run-running` }));

    expect(screen.getByRole('dialog', { name: 'cancel-run-modal' })).toBeInTheDocument();
    expect(cancelRun).not.toHaveBeenCalled();
  });

  test('patches only the cancelled row to CANCELLING after a successful confirmed cancel, without refreshing the page', () => {
    routerRefresh.mockClear();
    nodeSetData.mockClear();

    render(<EvaluationListView route={ApplicationRoute.Runs} baseColumns={[]} getData={noopGetData} />);

    fireEvent.click(screen.getByRole('button', { name: `${ActionMenuOperationI18nKey.Stop}:run-running` }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Cancel' }));

    expect(cancelRun).toHaveBeenCalledWith('run-running');
    expect(nodeSetData).toHaveBeenCalledOnce();
    expect(nodeSetData).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'run-running', status: RunStatus.CANCELLING }),
    );
    expect(routerRefresh).not.toHaveBeenCalled();
  });
});

describe('EvaluationListView — name links', () => {
  test('links a plain name column to the entity details page', () => {
    render(
      <EvaluationListView
        route={ApplicationRoute.TestSuites}
        baseColumns={[{ field: 'name' }]}
        getData={noopGetData}
      />,
    );

    const nameColumn = listProps.columnDefs.find((col: any) => col.field === 'name');

    expect(nameColumn.cellRendererParams.getHref({ id: 'suite-1' })).toBe('/test-suites/suite-1');
  });

  test('links the run name column on the runs list', () => {
    render(
      <EvaluationListView
        route={ApplicationRoute.Runs}
        baseColumns={[{ colId: 'testRunName', field: 'testRunName' }]}
        getData={noopGetData}
      />,
    );

    const nameColumn = listProps.columnDefs.find((col: any) => col.colId === 'testRunName');

    expect(nameColumn.cellRendererParams.getHref({ id: 'run-1' })).toBe(
      getUrnForEntity(ApplicationRoute.Runs, { id: 'run-1' }),
    );
  });

  test('links the test suite id on the runs list to that test suite', () => {
    render(
      <EvaluationListView
        route={ApplicationRoute.Runs}
        baseColumns={[{ colId: 'testSuiteId', field: 'testSuiteId' }]}
        getData={noopGetData}
      />,
    );

    const suiteColumn = listProps.columnDefs.find((col: any) => col.colId === 'testSuiteId');

    expect(suiteColumn.cellRendererParams.getHref({ testSuiteId: 'suite-1' })).toBe('/test-suites/suite-1');
    expect(suiteColumn.cellRendererParams.getHref({})).toBeUndefined();
  });

  test('leaves a test suite id column outside the runs list as text', () => {
    render(
      <EvaluationListView
        route={ApplicationRoute.Datasets}
        baseColumns={[{ colId: 'testSuiteId', field: 'testSuiteId' }]}
        getData={noopGetData}
      />,
    );

    const suiteColumn = listProps.columnDefs.find((col: any) => col.colId === 'testSuiteId');

    expect(suiteColumn.cellRendererParams).toBeUndefined();
  });

  test('does not navigate on a cell click', () => {
    render(<EvaluationListView route={ApplicationRoute.Datasets} baseColumns={[]} getData={noopGetData} />);

    expect(listProps.additionalGridOptions.onCellClicked).toBeUndefined();
  });
});

describe('EvaluationListView — polling cancelling rows', () => {
  const tick = async () => {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(RUN_CANCEL_POLL_INTERVAL);
    });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    nodeSetData.mockClear();
    vi.mocked(getRun).mockReset();
    showNotification.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('polls the cancelling row and writes back its settled status for the Runs route', async () => {
    vi.mocked(getRun).mockResolvedValue({ id: 'run-cancelling', status: RunStatus.CANCELLED } as any);

    render(<EvaluationListView route={ApplicationRoute.Runs} baseColumns={[]} getData={noopGetData} />);
    await tick();

    expect(getRun).toHaveBeenCalledOnce();
    expect(getRun).toHaveBeenCalledWith('run-cancelling');
    expect(nodeSetData).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'run-cancelling', status: RunStatus.CANCELLED }),
    );
  });

  test.each([ApplicationRoute.TestSuites, ApplicationRoute.Datasets, ApplicationRoute.Metrics])(
    'does not poll for the %s route',
    async (route) => {
      render(<EvaluationListView route={route} baseColumns={[]} getData={noopGetData} />);
      await tick();

      expect(getRun).not.toHaveBeenCalled();
    },
  );

  test('reports a failed cancellation once when a polled row comes back running', async () => {
    vi.mocked(getRun).mockResolvedValue({ id: 'run-cancelling', status: RunStatus.RUNNING } as any);

    render(<EvaluationListView route={ApplicationRoute.Runs} baseColumns={[]} getData={noopGetData} />);
    await tick();

    expect(showNotification).toHaveBeenCalledOnce();
    expect(showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ type: NotificationType.error, title: RunsI18nKey.CancelRunFailed }),
    );
    expect(nodeSetData).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'run-cancelling', status: RunStatus.RUNNING }),
    );
  });

  test('reports nothing when a polled row settles as cancelled', async () => {
    vi.mocked(getRun).mockResolvedValue({ id: 'run-cancelling', status: RunStatus.CANCELLED } as any);

    render(<EvaluationListView route={ApplicationRoute.Runs} baseColumns={[]} getData={noopGetData} />);
    await tick();

    expect(showNotification).not.toHaveBeenCalled();
  });
});
