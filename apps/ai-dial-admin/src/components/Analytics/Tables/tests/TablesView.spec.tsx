import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { listIngestFailures, listTableBackfillRuns } from '@/src/app/[lang]/tables/actions';
import { tableDetailHref } from '@/src/components/Analytics/Tables/utils';
import TablesView from '@/src/components/Analytics/Tables/TablesView';
import { ACTIONS_COLUMN_CEL_ID } from '@/src/constants/ag-grid';
import {
  ActionMenuOperationI18nKey,
  AnalyticsTableAccessI18nKey,
  AnalyticsTablesI18nKey,
  BackfillI18nKey,
  ButtonsI18nKey,
  IngestFailuresI18nKey,
  MenuI18nKey,
} from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { AnalyticsTable, AnalyticsTableType, TableStatus } from '@/src/models/analytics/table';
import { IngestFailureState } from '@/src/models/analytics/ingest-failure';
import { TableBackfillRun, TableBackfillState } from '@/src/models/analytics/table-backfill';

vi.mock('@/src/app/[lang]/tables/actions');
// Mock the ellipsis tooltip so the delete confirmation's Name value is plain, assertable text.
vi.mock('@epam/ai-dial-ui-kit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-ui-kit')>();
  return {
    ...actual,
    EllipsisTooltip: ({ text }: { text: string }) => <span>{text}</span>,
  };
});

interface MockActionItem {
  id: string;
  onClick?: (entity?: AnalyticsTable) => void;
  hidden?: (api: unknown, node: { data?: AnalyticsTable }) => boolean;
  isDanger?: boolean;
}

interface MockColDef {
  colId?: string;
  field?: string;
  filter?: string;
  floatingFilter?: boolean;
  floatingFilterComponent?: unknown;
  type?: string;
  cellClass?: string;
  headerClass?: string;
  cellRenderer?: (params: { data: AnalyticsTable; value?: unknown }) => React.ReactNode;
  valueGetter?: (params: { data: AnalyticsTable }) => unknown;
  cellRendererParams?: { items?: MockActionItem[] };
}

const permissions = {
  canCreate: true,
  canDelete: true,
  canManageRoles: true,
  canWrite: true,
  canModify: true,
  canChangeSensitive: true,
  isRowsRestricted: false,
  isColumnsRestricted: false,
};

// The grid is a stand-in, so a cell renderer is reached through the column defs it was handed.
let lastColumnDefs: MockColDef[] = [];
vi.mock('@/src/hooks/use-analytics-table-permissions', () => ({
  useAnalyticsTablePermissions: () => permissions,
}));

// Row actions are rendered as buttons per row so tests can trigger Delete/Edit for a specific table.
vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({ rowData, columnDefs }: { rowData?: AnalyticsTable[]; columnDefs?: MockColDef[] }) => {
    lastColumnDefs = columnDefs ?? [];
    const items = columnDefs?.find((c) => c.field === ACTIONS_COLUMN_CEL_ID)?.cellRendererParams?.items ?? [];
    return (
      <div>
        <div>catalog rows: {rowData?.length ?? 0}</div>
        <div>cols: {columnDefs?.map((c) => c.colId ?? c.field).join('|')}</div>
        <div>row actions: {items.map((i) => i.id).join('|')}</div>
        {rowData?.map((row) => (
          <div key={row.name}>
            {items.map((item) => (
              <button key={item.id} onClick={() => item.onClick?.(row)}>
                {item.id}:{row.name}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  },
}));

const COLUMN_ORDER = ['name', 'description', 'type', 'source_table', 'columnsCount', 'status', 'system'];

const TABLES: AnalyticsTable[] = [
  { name: 'dial_usage_log', type: AnalyticsTableType.Source, status: TableStatus.Active },
  { name: 'rate_analytics', type: AnalyticsTableType.Source, status: TableStatus.Pending },
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listTableBackfillRuns).mockResolvedValue({ success: true, response: [] });
  Object.assign(permissions, {
    canCreate: true,
    canDelete: true,
    canManageRoles: true,
    canWrite: true,
    canModify: true,
  });
});

describe('TablesView — type and system tags', () => {
  const renderCell = (field: string, data: AnalyticsTable) => {
    render(<TablesView initialTables={TABLES} />);
    const column = lastColumnDefs.find((c) => c.field === field || c.colId === field);
    const value = column?.valueGetter?.({ data });

    return render(<>{column?.cellRenderer?.({ data, value })}</>);
  };

  test('names a table’s kind with a round tinted pill', () => {
    renderCell('type', { ...TABLES[0], type: AnalyticsTableType.Enrichment });

    expect(screen.getByText(AnalyticsTablesI18nKey.TypeEnrichment).className).toContain('rounded-full');
  });

  test('marks a system table with a tag', () => {
    renderCell('system', { ...TABLES[0], system: true });

    expect(screen.getByText(AnalyticsTablesI18nKey.System).className).toContain('bg-control-neutral-hover-muted');
  });

  test('leaves the system cell empty for a table that is not one', () => {
    const { container } = renderCell('system', { ...TABLES[0], system: false });

    expect(container).toBeEmptyDOMElement();
  });
});

describe('TablesView — status column', () => {
  const statusValue = (status?: TableStatus) => {
    render(<TablesView initialTables={TABLES} />);
    const column = lastColumnDefs.find((c) => c.colId === 'status');

    return column?.valueGetter?.({ data: { ...TABLES[0], status } });
  };

  test.each([
    [TableStatus.Pending, AnalyticsTablesI18nKey.StatusPending],
    [TableStatus.Active, AnalyticsTablesI18nKey.StatusActive],
    [TableStatus.Failed, AnalyticsTablesI18nKey.StatusFailed],
  ])('reads a %s table as the label its badge shows', (status, label) => {
    expect(statusValue(status)).toBe(label);
  });

  test('reads a table without a status as empty', () => {
    expect(statusValue(undefined)).toBe('');
  });
});

describe('TablesView — columns and filters', () => {
  const dataColumns = () => lastColumnDefs.filter((c) => COLUMN_ORDER.includes(c.colId ?? c.field ?? ''));

  test('orders the columns as name, description, type, source, columns, status, system', () => {
    render(<TablesView initialTables={TABLES} />);

    expect(dataColumns().map((c) => c.colId ?? c.field)).toEqual(COLUMN_ORDER);
  });

  test('offers a column filter on every data column', () => {
    render(<TablesView initialTables={TABLES} />);

    dataColumns().forEach((column) => {
      expect(column.filter).toBeTruthy();
      expect(column.floatingFilter).toBe(true);
    });
  });

  test.each(['columnsCount', 'status', 'system'])('shows only the filter button on the %s column', (colId) => {
    render(<TablesView initialTables={TABLES} />);

    expect(lastColumnDefs.find((c) => c.colId === colId)?.floatingFilterComponent).toBeDefined();
  });

  test.each(['name', 'description', 'type', 'source_table'])('keeps the search input on the %s column', (id) => {
    render(<TablesView initialTables={TABLES} />);

    expect(lastColumnDefs.find((c) => (c.colId ?? c.field) === id)?.floatingFilterComponent).toBeUndefined();
  });

  test('right-aligns the column count, header and values, and reads it as a number', () => {
    render(<TablesView initialTables={TABLES} />);
    const column = lastColumnDefs.find((c) => c.colId === 'columnsCount');

    expect(column?.type).toBe('rightAligned');
    expect(column?.cellClass).toBe('align-right');
    expect(column?.headerClass).toBe('align-right');
    expect(column?.filter).toBe('agNumberColumnFilter');
    expect(column?.valueGetter?.({ data: { ...TABLES[0], column_count: 7 } })).toBe(7);
    expect(column?.valueGetter?.({ data: TABLES[0] })).toBe(0);
  });
});

describe('TablesView — source table link', () => {
  const sourceColumnHref = (data: Partial<AnalyticsTable>) => {
    render(<TablesView initialTables={TABLES} />);
    const column = lastColumnDefs.find((c) => c.field === 'source_table');

    return (column?.cellRendererParams as { getHref: (row: Partial<AnalyticsTable>) => string | undefined }).getHref(
      data,
    );
  };

  test('links an enrichment source table to its details page', () => {
    expect(sourceColumnHref({ ...TABLES[0], source_table: 'dial_usage_log' })).toBe(tableDetailHref('dial_usage_log'));
  });

  test('gives no link to a table without a source', () => {
    expect(sourceColumnHref({ ...TABLES[0], source_table: undefined })).toBeUndefined();
  });
});

describe('TablesView — Rows restricted badge', () => {
  const renderNameCell = (data: AnalyticsTable) => {
    render(<TablesView initialTables={TABLES} />);
    const nameColumn = lastColumnDefs.find((c) => c.field === 'name');

    return render(<>{nameColumn?.cellRenderer?.({ data })}</>);
  };

  test('shows the badge beside the name of a table that confines the viewer', () => {
    renderNameCell({ ...TABLES[0], permissions: { rows_restricted: true } as AnalyticsTable['permissions'] });

    expect(screen.getAllByText('dial_usage_log').length).toBeGreaterThan(0);
    expect(screen.getByText(AnalyticsTableAccessI18nKey.RowsRestricted)).toBeInTheDocument();
  });

  test('shows no badge for a table that does not confine the viewer', () => {
    renderNameCell({ ...TABLES[0], permissions: { rows_restricted: false } as AnalyticsTable['permissions'] });

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RowsRestricted)).toBeNull();
  });

  test('shows no badge for a table that reports no permissions', () => {
    renderNameCell(TABLES[0]);

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RowsRestricted)).toBeNull();
    expect(screen.queryByText(AnalyticsTableAccessI18nKey.ColumnsRestricted)).toBeNull();
  });

  test('shows the Columns restricted badge for a table that limits the viewer to some columns', () => {
    renderNameCell({ ...TABLES[0], permissions: { columns_restricted: true } as AnalyticsTable['permissions'] });

    expect(screen.getByText(AnalyticsTableAccessI18nKey.ColumnsRestricted)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RowsRestricted)).toBeNull();
  });

  test('links the name to the table detail page and keeps the badge outside the link', () => {
    renderNameCell({ ...TABLES[0], permissions: { rows_restricted: true } as AnalyticsTable['permissions'] });

    const link = screen.getByRole('link', { name: 'dial_usage_log' });
    expect(link).toHaveAttribute('href', tableDetailHref('dial_usage_log'));
    expect(link).not.toHaveTextContent(AnalyticsTableAccessI18nKey.RowsRestricted);
  });
});

describe('TablesView', () => {
  test('heads the page with the shared header that carries the table actions', () => {
    render(<TablesView initialTables={TABLES} />);

    const header = within(screen.getByRole('banner'));
    expect(header.getByRole('heading', { level: 1, name: MenuI18nKey.Tables })).toBeInTheDocument();
    expect(header.getByRole('button', { name: ButtonsI18nKey.Create })).toBeInTheDocument();
  });

  test('renders the server-provided catalog and one Create button for an admin', () => {
    render(<TablesView initialTables={TABLES} />);

    expect(screen.getByText('catalog rows: 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeInTheDocument();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('opens the one create dialog from the Create button, with no type chosen first', async () => {
    const user = userEvent.setup();
    render(<TablesView initialTables={TABLES} />);
    expect(screen.queryByText(AnalyticsTablesI18nKey.CreateTableTitle)).toBeNull();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    expect(await screen.findByText(AnalyticsTablesI18nKey.CreateTableTitle)).toBeInTheDocument();
  });

  test('closes the create dialog through Cancel', async () => {
    const user = userEvent.setup();
    render(<TablesView initialTables={TABLES} />);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(screen.queryByText(AnalyticsTablesI18nKey.CreateTableTitle)).toBeNull();
  });

  test('offers no Create button to a caller who cannot create', () => {
    permissions.canCreate = false;
    render(<TablesView initialTables={TABLES} />);

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Create })).toBeNull();
  });

  test('renders an empty catalog', () => {
    render(<TablesView initialTables={[]} />);

    expect(screen.getByText('catalog rows: 0')).toBeInTheDocument();
  });

  test('the grid includes a status column', () => {
    render(<TablesView initialTables={TABLES} />);

    expect(screen.getByText(/^cols:/)).toHaveTextContent('status');
  });

  test('the grid includes a source-table column', () => {
    render(<TablesView initialTables={TABLES} />);

    expect(screen.getByText(/^cols:/)).toHaveTextContent('source_table');
  });

  test('the row action menu offers Open in new tab and Delete, and no Edit', () => {
    render(<TablesView initialTables={TABLES} />);

    const rowActions = screen.getByText(/^row actions:/);
    expect(rowActions).toHaveTextContent(ActionMenuOperationI18nKey.Open_in_new_tab);
    expect(rowActions).toHaveTextContent(ActionMenuOperationI18nKey.Delete);
    expect(rowActions).not.toHaveTextContent(ActionMenuOperationI18nKey.Edit);
  });

  test('opens the row’s table in a new tab from the row menu', async () => {
    const user = userEvent.setup();
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<TablesView initialTables={TABLES} />);

    await user.click(
      screen.getByRole('button', { name: `${ActionMenuOperationI18nKey.Open_in_new_tab}:rate_analytics` }),
    );

    expect(open).toHaveBeenCalledWith(tableDetailHref('rate_analytics'), '_blank');
  });

  test('marks Delete as a dangerous entry and Open in new tab as a plain one', () => {
    render(<TablesView initialTables={TABLES} />);
    const items = lastColumnDefs.find((c) => c.field === ACTIONS_COLUMN_CEL_ID)?.cellRendererParams?.items ?? [];

    expect(items.find((i) => i.id === ActionMenuOperationI18nKey.Delete)?.isDanger).toBe(true);
    expect(items.find((i) => i.id === ActionMenuOperationI18nKey.Open_in_new_tab)?.isDanger).toBeFalsy();
  });

  describe('Delete visibility', () => {
    const isDeleteHidden = (data: AnalyticsTable) => {
      render(<TablesView initialTables={TABLES} />);
      const items = lastColumnDefs.find((c) => c.field === ACTIONS_COLUMN_CEL_ID)?.cellRendererParams?.items ?? [];

      return items.find((i) => i.id === ActionMenuOperationI18nKey.Delete)?.hidden?.({}, { data });
    };

    test('hides Delete on a system table, which keeps only Open in new tab', () => {
      expect(isDeleteHidden({ ...TABLES[0], system: true })).toBe(true);
    });

    test('hides Delete from a caller who cannot delete', () => {
      permissions.canDelete = false;

      expect(isDeleteHidden(TABLES[0])).toBe(true);
    });

    test('offers Delete on a table the caller may delete', () => {
      expect(isDeleteHidden(TABLES[0])).toBe(false);
    });
  });

  test('hides the Create button when the user cannot create', () => {
    permissions.canCreate = false;
    render(<TablesView initialTables={TABLES} />);

    expect(screen.getByText('catalog rows: 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Create })).not.toBeInTheDocument();
  });

  test('the delete confirmation names the table being deleted', async () => {
    const user = userEvent.setup();
    render(<TablesView initialTables={TABLES} />);

    await user.click(screen.getByRole('button', { name: `${ActionMenuOperationI18nKey.Delete}:rate_analytics` }));

    const dialog = within(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.DeleteConfirmTitle }));
    expect(dialog.getByText(new RegExp(`^${AnalyticsTablesI18nKey.Name}`))).toBeInTheDocument();
    expect(dialog.getByText('rate_analytics')).toBeInTheDocument();
  });
});

describe('TablesView — Backfill data', () => {
  const runningRun: TableBackfillRun = {
    runId: 'run-1',
    from: '2026-09-01',
    to: '2026-09-30',
    daysTotal: 30,
    state: TableBackfillState.Running,
    daysCompleted: 11,
    daysFailed: 0,
    filesProcessed: 10,
    rowsInserted: 100,
    rowsSkipped: 0,
    rowsDropped: 0,
    startedAt: '2026-09-24T10:00:00Z',
  };

  afterEach(() => {
    Object.assign(useAppContext(), { isFullAdmin: true });
  });

  // The banner has no state of its own to wait on when it stays hidden, so wait for the read's promise itself
  // to resolve and let the component's continuation run before asserting the banner never appeared.
  const settledRead = async () => {
    await vi.mocked(listTableBackfillRuns).mock.results[0].value;
    await act(async () => {});
  };

  test('offers the button to a full admin when no run is in progress', async () => {
    render(<TablesView initialTables={TABLES} />);

    expect(await screen.findByRole('button', { name: BackfillI18nKey.TableTitle })).toBeInTheDocument();
    expect(screen.queryByText(BackfillI18nKey.BannerTable)).toBeNull();
  });

  test('withholds the button and the banner from a caller who is not a full admin, and asks nothing', async () => {
    Object.assign(useAppContext(), { isFullAdmin: false });
    permissions.canCreate = true;
    vi.mocked(listTableBackfillRuns).mockResolvedValue({ success: true, response: [runningRun] });

    render(<TablesView initialTables={TABLES} />);

    expect(screen.queryByRole('button', { name: BackfillI18nKey.TableTitle })).toBeNull();
    expect(screen.queryByText(BackfillI18nKey.BannerTable)).toBeNull();
    expect(listTableBackfillRuns).not.toHaveBeenCalled();
  });

  test('states a run in progress above the listing and withholds the button', async () => {
    vi.mocked(listTableBackfillRuns).mockResolvedValue({ success: true, response: [runningRun] });

    render(<TablesView initialTables={TABLES} />);

    expect(await screen.findByText(BackfillI18nKey.BannerTable)).toBeInTheDocument();
    expect(screen.getByText(BackfillI18nKey.BannerTableStarted)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: BackfillI18nKey.TableTitle })).toBeNull();
  });

  test('asks only for runs that are running, so a finished run shows no banner', async () => {
    render(<TablesView initialTables={TABLES} />);

    await vi.waitFor(() => expect(listTableBackfillRuns).toHaveBeenCalledWith(TableBackfillState.Running));
    await settledRead();
    expect(screen.queryByText(BackfillI18nKey.BannerTable)).toBeNull();
  });

  test('shows no banner when the read fails', async () => {
    vi.mocked(listTableBackfillRuns).mockResolvedValue({ success: false, errorMessage: 'unavailable' });

    render(<TablesView initialTables={TABLES} />);

    await vi.waitFor(() => expect(listTableBackfillRuns).toHaveBeenCalled());
    await settledRead();
    expect(screen.queryByText(BackfillI18nKey.BannerTable)).toBeNull();
  });

  test('reads the run again while it runs and drops the banner once it has finished', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      vi.mocked(listTableBackfillRuns)
        .mockResolvedValueOnce({ success: true, response: [runningRun] })
        .mockResolvedValue({ success: true, response: [] });
      render(<TablesView initialTables={TABLES} />);
      await screen.findByText(BackfillI18nKey.BannerTable);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });

      expect(await screen.findByRole('button', { name: BackfillI18nKey.TableTitle })).toBeInTheDocument();
      expect(screen.queryByText(BackfillI18nKey.BannerTable)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  test('is closed until it is asked for', async () => {
    render(<TablesView initialTables={TABLES} />);

    await screen.findByRole('button', { name: BackfillI18nKey.TableTitle });

    expect(screen.queryByRole('dialog', { name: BackfillI18nKey.TableTitle })).toBeNull();
  });

  test('opens the backfill drawer from the button', async () => {
    const user = userEvent.setup();
    render(<TablesView initialTables={TABLES} />);

    await user.click(await screen.findByRole('button', { name: BackfillI18nKey.TableTitle }));

    expect(await screen.findByRole('dialog', { name: BackfillI18nKey.TableTitle })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: BackfillI18nKey.Start })).toBeInTheDocument();
  });

  test('opens the backfill drawer from the banner', async () => {
    const user = userEvent.setup();
    vi.mocked(listTableBackfillRuns).mockResolvedValue({ success: true, response: [runningRun] });
    render(<TablesView initialTables={TABLES} />);

    await user.click(await screen.findByRole('button', { name: BackfillI18nKey.ViewRun }));

    expect(await screen.findByRole('dialog', { name: BackfillI18nKey.TableTitle })).toBeInTheDocument();
  });

  test('closes the backfill drawer through its close control', async () => {
    const user = userEvent.setup();
    render(<TablesView initialTables={TABLES} />);
    await user.click(await screen.findByRole('button', { name: BackfillI18nKey.TableTitle }));

    await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Close }));

    expect(screen.queryByRole('dialog', { name: BackfillI18nKey.TableTitle })).toBeNull();
  });

  test('closes the backfill drawer when the page around it is pressed', async () => {
    const user = userEvent.setup();
    render(<TablesView initialTables={TABLES} />);
    await user.click(await screen.findByRole('button', { name: BackfillI18nKey.TableTitle }));

    fireEvent.mouseDown(
      (await screen.findByRole('dialog', { name: BackfillI18nKey.TableTitle })).parentElement as HTMLElement,
    );

    expect(screen.queryByRole('dialog', { name: BackfillI18nKey.TableTitle })).toBeNull();
  });
});

describe('TablesView — ingest failures', () => {
  const serveCount = (total: number) =>
    vi.mocked(listIngestFailures).mockResolvedValue({
      success: true,
      response: {
        failures: [],
        truncated: false,
        total,
        by_state: { parked: total, pending: 0 },
        retry_sweep: { enabled: true, max_per_sweep: 500 },
      },
    });

  afterEach(() => {
    Object.assign(useAppContext(), { isFullAdmin: true });
  });

  test('offers the button with the exact number that needs retry in its name', async () => {
    serveCount(1500);
    render(<TablesView initialTables={TABLES} />);

    expect(await screen.findByRole('button', { name: IngestFailuresI18nKey.ButtonAria })).toBeTruthy();
    expect(screen.getByText('1500')).toBeTruthy();
    expect(listIngestFailures).toHaveBeenCalledWith({ state: IngestFailureState.Parked, limit: 1 });
  });

  test('carries no number when nothing needs retry', async () => {
    serveCount(0);
    render(<TablesView initialTables={TABLES} />);

    expect(await screen.findByRole('button', { name: IngestFailuresI18nKey.Title })).toBeTruthy();
  });

  test('withholds the button from a caller who is not a full admin, and asks nothing', async () => {
    Object.assign(useAppContext(), { isFullAdmin: false });
    serveCount(3);
    render(<TablesView initialTables={TABLES} />);

    await act(async () => {});
    expect(screen.queryByRole('button', { name: IngestFailuresI18nKey.Title })).toBeNull();
    expect(listIngestFailures).not.toHaveBeenCalled();
  });

  test('withholds the button from a service that does not serve the listing', async () => {
    vi.mocked(listIngestFailures).mockResolvedValue({ success: false, status: 404 });
    render(<TablesView initialTables={TABLES} />);

    await vi.waitFor(() => expect(listIngestFailures).toHaveBeenCalled());
    await act(async () => {});
    expect(screen.queryByRole('button', { name: IngestFailuresI18nKey.Title })).toBeNull();
  });

  test('opens the drawer and reads the number again when it closes', async () => {
    const user = userEvent.setup();
    serveCount(0);
    render(<TablesView initialTables={TABLES} />);

    await user.click(await screen.findByRole('button', { name: IngestFailuresI18nKey.Title }));
    expect(await screen.findByRole('dialog', { name: IngestFailuresI18nKey.Title })).toBeTruthy();

    vi.mocked(listIngestFailures).mockClear();
    await user.keyboard('{Escape}');

    await vi.waitFor(() =>
      expect(listIngestFailures).toHaveBeenCalledWith({ state: IngestFailureState.Parked, limit: 1 }),
    );
  });
});
