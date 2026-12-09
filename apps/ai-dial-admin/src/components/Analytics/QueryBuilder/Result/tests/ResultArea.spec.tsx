import { FC, useState } from 'react';

import { ColDef, GetRowIdParams, ValueFormatterParams, ValueGetterParams } from 'ag-grid-community';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import ResultArea from '@/src/components/Analytics/QueryBuilder/Result/ResultArea';
import { DEFAULT_CHART_CONFIG } from '@/src/constants/analytics/query-builder';
import { QueryMode, StructuredQueryResult } from '@/src/models/analytics/query';
import {
  ChartConfig,
  ExecutedQueryMeta,
  QueryRequestKind,
  QueryResultView,
  ResultValueClass,
} from '@/src/models/analytics/query-builder';

// Captures the columnDefs GridView receives on each render, so a test can call a column's own
// valueFormatter directly and prove the fragment from getValueClassColumn reached the grid.
const { capturedColumnDefs } = vi.hoisted(() => ({ capturedColumnDefs: { current: [] as ColDef[] } }));

// Renders the ids the grid would key its rows by: the kit grid merges rows that share an id, so distinct ids are what
// keeps every returned row on screen. Mirrors the real chain — AgGridWrapper forwards `getRowId` only with
// `isLiveData`, and without one the kit falls back to the row's `id` or its JSON.
vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({
    rowData,
    columnDefs,
    getRowId,
    isLiveData,
  }: {
    rowData?: unknown[];
    columnDefs?: ColDef[];
    getRowId?: (params: GetRowIdParams) => string;
    isLiveData?: boolean;
  }) => {
    capturedColumnDefs.current = columnDefs ?? [];
    const kitDefaultRowId = (data: unknown) => String((data as { id?: unknown }).id ?? JSON.stringify(data));
    const rowIds = rowData?.map((data) =>
      isLiveData && getRowId ? getRowId({ data } as GetRowIdParams) : kitDefaultRowId(data),
    );
    return (
      <>
        <div>grid rows: {rowData?.length ?? 0}</div>
        <div>distinct row ids: {new Set(rowIds).size}</div>
      </>
    );
  },
}));

const getTable = vi.hoisted(() => vi.fn());
vi.mock('@/src/app/[lang]/tables/actions', () => ({ getTable }));

const formatWith = (col: ColDef | undefined, value: unknown): string =>
  (col?.valueFormatter as (p: ValueFormatterParams) => string)({ value } as ValueFormatterParams);

const AGG_RESULT: StructuredQueryResult = {
  columns: ['deployment', 'total'],
  rows: [
    { deployment: 'gpt-4o', total: 120 },
    { deployment: 'claude', total: 80 },
  ],
  totalCount: 42,
};

const AGG_META: ExecutedQueryMeta = {
  kind: QueryRequestKind.Structured,
  mode: QueryMode.Aggregate,
  dimensionColumns: ['deployment'],
  aggregateColumns: ['total'],
  columnLabels: {},
  columnValueClasses: { total: ResultValueClass.Compact },
};

const ROW_META: ExecutedQueryMeta = {
  kind: QueryRequestKind.Structured,
  mode: QueryMode.Row,
  dimensionColumns: [],
  aggregateColumns: [],
  columnLabels: {},
  columnValueClasses: {},
};

const SQL_TRANSLATED_META: ExecutedQueryMeta = {
  kind: QueryRequestKind.Sql,
  mode: QueryMode.Aggregate,
  dimensionColumns: ['deployment'],
  aggregateColumns: ['total'],
  columnLabels: {},
  columnValueClasses: {},
};

const SQL_FALLBACK_META: ExecutedQueryMeta = {
  kind: QueryRequestKind.Sql,
  mode: QueryMode.Row,
  dimensionColumns: ['event_id', 'project_id'],
  aggregateColumns: [],
  columnLabels: {},
  columnValueClasses: {},
};

type AreaProps = Parameters<typeof ResultArea>[0];

// ResultArea is controlled by the orchestrator, so the view and chart config live above it. This
// harness supplies that state locally, keeping the switcher interactive in tests that click it.
const ControlledArea: FC<Omit<AreaProps, 'view' | 'onChangeView' | 'chartConfig' | 'onChangeChartConfig'>> = (
  props,
) => {
  const [view, setView] = useState(QueryResultView.Table);
  const [chartConfig, setChartConfig] = useState<ChartConfig>(DEFAULT_CHART_CONFIG);

  return (
    <ResultArea
      {...props}
      view={view}
      onChangeView={setView}
      chartConfig={chartConfig}
      onChangeChartConfig={setChartConfig}
    />
  );
};

const renderArea = (overrides: Partial<AreaProps> = {}) => {
  const props = {
    result: null,
    meta: null,
    isRunning: false,
    ...overrides,
  };
  render(<ControlledArea {...props} />);
  return props;
};

describe('QueryBuilder :: ResultArea', () => {
  beforeEach(() => localStorage.setItem('query-builder-chart-panel-open', 'true'));

  test('shows the pre-run empty state', () => {
    renderArea();
    expect(screen.getByText('QueryBuilder.ResultsReadyTitle')).toBeInTheDocument();
    expect(screen.getByText('QueryBuilder.ResultsReadyDescription')).toBeInTheDocument();
  });

  test('says the query changed instead of the row count when the shown result is out of date', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META, isQueryChanged: true });

    expect(screen.getByRole('status')).toHaveTextContent(/^QueryBuilder.ResultsQueryChanged$/);
    expect(screen.getByText('grid rows: 2')).toBeInTheDocument();
  });

  test.each([
    ['dims an out-of-date result', true, true],
    ['leaves a current result at full strength', false, false],
  ])('%s', (_case, isQueryChanged, isDimmed) => {
    renderArea({ result: AGG_RESULT, meta: AGG_META, isQueryChanged });

    expect(!!screen.getByText('grid rows: 2').closest('.opacity-60')).toBe(isDimmed);
  });

  test('reports the returned rows out of the total and renders the grid for a result', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META });

    expect(screen.getByRole('status')).toHaveTextContent(/^QueryChips.ResultsCountOfTotal$/);
    expect(screen.getByText('grid rows: 2')).toBeInTheDocument();
  });

  test('reports the returned rows alone when the response has no total', () => {
    renderArea({ result: { ...AGG_RESULT, totalCount: undefined }, meta: AGG_META });

    expect(screen.getByRole('status')).toHaveTextContent(/^QueryChips.ResultsCount$/);
  });

  test('reports the row count for a result with no rows', () => {
    renderArea({ result: { columns: [], rows: [] }, meta: ROW_META });

    expect(screen.getByRole('status')).toHaveTextContent(/^QueryChips.ResultsCount$/);
  });

  test.each([
    ['before a run', {}],
    ['while a first run is in flight', { isRunning: true }],
  ])('reports no row count %s', (_case, flags) => {
    renderArea(flags);

    expect(screen.getByRole('radiogroup', { name: 'QueryBuilder.ResultViewSwitcher' })).toBeInTheDocument();
    expect(screen.queryByText(/QueryChips.ResultsCount/)).toBeNull();
  });

  test('renders the actions slot beside the export', () => {
    renderArea({
      result: AGG_RESULT,
      meta: AGG_META,
      onExportCsv: vi.fn(),
      actions: <button type="button">Save query</button>,
    });

    expect(screen.getByRole('button', { name: 'Save query' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'QueryBuilder.ExportCsv' })).toBeInTheDocument();
  });

  test('renders the actions slot before a run, when there is nothing to export', () => {
    renderArea({ onExportCsv: vi.fn(), actions: <button type="button">Save query</button> });

    expect(screen.getByRole('button', { name: 'Save query' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'QueryBuilder.ExportCsv' })).toBeNull();
  });

  test('gives identical rows distinct ids, so the grid shows every row the run returned', () => {
    const rows = Array.from({ length: 6 }, () => ({ client_type: 'web' }));
    renderArea({ result: { columns: ['client_type'], rows }, meta: ROW_META });

    expect(screen.getByText('grid rows: 6')).toBeInTheDocument();
    expect(screen.getByText('distinct row ids: 6')).toBeInTheDocument();
  });

  test('reads a cell from the wrapped row the grid holds', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META });

    const deployment = capturedColumnDefs.current.find((col) => col.field === 'deployment');
    const value = (deployment?.valueGetter as (p: ValueGetterParams) => unknown)({
      data: { index: 1, values: AGG_RESULT.rows[1] },
    } as ValueGetterParams);

    expect(value).toBe('claude');
  });

  test('empty result shows the no-rows state', () => {
    renderArea({ result: { columns: [], rows: [] }, meta: ROW_META });
    expect(screen.getByText('QueryBuilder.NoRows')).toBeInTheDocument();
  });

  test('chart view renders chart controls for an aggregate result', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: AGG_META });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByRole('combobox', { name: /^QueryBuilder.ChartXAxis/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /^QueryBuilder.ChartYAxis/ })).toBeInTheDocument();
  });

  test('chart view shows a hint for a grouped result with no aggregate columns', async () => {
    const user = userEvent.setup();
    renderArea({
      result: { columns: ['event_id', 'project_id'], rows: [{ event_id: '1', project_id: 'p' }] },
      meta: { ...AGG_META, dimensionColumns: ['event_id', 'project_id'], aggregateColumns: [] },
    });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByText('QueryBuilder.ChartNoValueColumn')).toBeInTheDocument();
  });

  test('chart view shows the no-value-column hint for an ungrouped total that is not a number', async () => {
    const user = userEvent.setup();
    renderArea({
      result: { columns: ['latest'], rows: [{ latest: 'n/a' }] },
      meta: { ...AGG_META, dimensionColumns: [], aggregateColumns: ['latest'] },
    });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByText('QueryBuilder.ChartNoValueColumn')).toBeInTheDocument();
  });

  test('chart view shows a hint for a row-mode result', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: ROW_META });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByText('QueryBuilder.ChartNoDimension')).toBeInTheDocument();
  });

  test('chart view renders chart controls for a translated SQL result', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: SQL_TRANSLATED_META });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByRole('combobox', { name: /^QueryBuilder.ChartXAxis/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /^QueryBuilder.ChartYAxis/ })).toBeInTheDocument();
  });

  test('chart view shows the no-value-column hint for a fallback SQL result', async () => {
    const user = userEvent.setup();
    renderArea({
      result: { columns: ['event_id', 'project_id'], rows: [{ event_id: '1', project_id: 'p' }] },
      meta: SQL_FALLBACK_META,
    });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByText('QueryBuilder.ChartNoValueColumn')).toBeInTheDocument();
    expect(screen.queryByText('QueryBuilder.ChartNoDimension')).not.toBeInTheDocument();
  });

  test('chart view shows the no-rows hint for an empty result', async () => {
    const user = userEvent.setup();
    renderArea({ result: { columns: [], rows: [] }, meta: AGG_META });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByText('QueryBuilder.ChartNoRows')).toBeInTheDocument();
  });

  test('formats a classified column while an unclassified column in the same result renders as today', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META });

    const totalColumn = capturedColumnDefs.current.find((col) => col.field === 'total');
    const deploymentColumn = capturedColumnDefs.current.find((col) => col.field === 'deployment');

    expect(formatWith(totalColumn, 4897666958)).toBe('4.9 B');
    expect(formatWith(deploymentColumn, 'gpt-4o')).toBe('gpt-4o');
  });

  test('reformats a column once a re-render classifies it, proving columnValueClasses re-triggers the memo', () => {
    const { rerender } = render(
      <ControlledArea result={AGG_RESULT} meta={{ ...AGG_META, columnValueClasses: {} }} isRunning={false} />,
    );

    const initialTotalColumn = capturedColumnDefs.current.find((col) => col.field === 'total');
    expect(formatWith(initialTotalColumn, 4897666958)).toBe('4897666958');

    rerender(
      <ControlledArea
        result={AGG_RESULT}
        meta={{ ...AGG_META, columnValueClasses: { total: ResultValueClass.Compact } }}
        isRunning={false}
      />,
    );

    const updatedTotalColumn = capturedColumnDefs.current.find((col) => col.field === 'total');
    expect(formatWith(updatedTotalColumn, 4897666958)).toBe('4.9 B');
  });
});

describe('QueryBuilder :: ResultArea — Export CSV', () => {
  const EXPORT_NAME = 'QueryBuilder.ExportCsv';

  test('offers no export before a run', () => {
    renderArea({ onExportCsv: vi.fn() });

    expect(screen.queryByRole('button', { name: EXPORT_NAME })).toBeNull();
  });

  test('offers an enabled export for a shown result and calls back on click', async () => {
    const user = userEvent.setup();
    const onExportCsv = vi.fn();
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv });

    await user.click(screen.getByRole('button', { name: EXPORT_NAME }));

    expect(onExportCsv).toHaveBeenCalledOnce();
  });

  test('keeps the export in the Chart view', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn() });

    await user.click(screen.getByRole('radio', { name: 'QueryBuilder.ViewChart' }));

    expect(screen.getByRole('button', { name: EXPORT_NAME })).toBeTruthy();
  });

  test('offers the export for a result with no rows', () => {
    renderArea({ result: { rows: [] }, meta: ROW_META, onExportCsv: vi.fn() });

    expect(screen.getByRole('button', { name: EXPORT_NAME })).toBeEnabled();
  });

  test.each([
    ['running', { isRunning: true }],
    ['exporting', { isExporting: true }],
  ])('blocks the export while %s', async (_state, flags) => {
    const user = userEvent.setup();
    const onExportCsv = vi.fn();
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv, ...flags });

    await user.click(screen.getByRole('button', { name: EXPORT_NAME }));

    expect(onExportCsv).not.toHaveBeenCalled();
  });

  test('marks the export busy while it runs and keeps its name', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn(), isExporting: true });

    expect(screen.getByRole('button', { name: EXPORT_NAME })).toHaveAttribute('aria-busy', 'true');
  });

  test('is not busy when no export runs', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn() });

    expect(screen.getByRole('button', { name: EXPORT_NAME })).toHaveAttribute('aria-busy', 'false');
  });

  test('states the row ceiling before the export is used', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn() });

    await user.hover(screen.getByRole('button', { name: EXPORT_NAME }));

    expect((await screen.findByRole('tooltip')).textContent).toBe('QueryBuilder.ExportCsvHint');
  });

  test('states the row ceiling on keyboard focus too', async () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn() });

    act(() => screen.getByRole('button', { name: EXPORT_NAME }).focus());

    expect((await screen.findByRole('tooltip')).textContent).toBe('QueryBuilder.ExportCsvHint');
  });

  test('carries the row ceiling as the button description', () => {
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn() });

    expect(screen.getByRole('button', { name: EXPORT_NAME, description: 'QueryBuilder.ExportCsvHint' })).toBeTruthy();
  });

  test('states the SQL ceiling for a SQL result', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: SQL_TRANSLATED_META, onExportCsv: vi.fn() });

    await user.hover(screen.getByRole('button', { name: EXPORT_NAME }));

    expect((await screen.findByRole('tooltip')).textContent).toBe('QueryBuilder.ExportCsvSqlHint');
  });

  test('states no ceiling when the export has none', async () => {
    const user = userEvent.setup();
    renderArea({ result: AGG_RESULT, meta: AGG_META, onExportCsv: vi.fn(), hasExportCeiling: false });

    const button = screen.getByRole('button', { name: EXPORT_NAME });
    await user.hover(button);

    expect(button).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByText('QueryBuilder.ExportCsvHint')).toBeNull();
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});

describe('QueryBuilder :: ResultArea :: access hint', () => {
  const EMPTY = { columns: [], rows: [] };
  const restricted = (isRestricted?: boolean) => ({
    success: true,
    response: { permissions: { rows_restricted: isRestricted } },
  });

  test('says no rows match the access when the source reports its rows restricted', async () => {
    getTable.mockResolvedValue(restricted(true));
    renderArea({ result: EMPTY, meta: { ...ROW_META, source: 'events' } });

    expect(await screen.findByText('QueryBuilder.NoRowsForAccess')).toBeInTheDocument();
    expect(screen.getByText('QueryBuilder.NoRows')).toBeInTheDocument();
    expect(getTable).toHaveBeenCalledExactlyOnceWith('events');
  });

  test.each([
    ['is not restricted', () => getTable.mockResolvedValue(restricted(false))],
    ['omits the flag', () => getTable.mockResolvedValue(restricted())],
    ['cannot be read', () => getTable.mockResolvedValue({ success: false })],
    ['fails to answer', () => getTable.mockRejectedValue(new Error('down'))],
  ])('keeps the plain empty state when the source %s', async (_name, arrange) => {
    getTable.mockClear();
    arrange();
    renderArea({ result: EMPTY, meta: { ...ROW_META, source: 'events' } });

    await act(async () => {});

    expect(screen.getByText('QueryBuilder.NoRows')).toBeInTheDocument();
    expect(screen.queryByText('QueryBuilder.NoRowsForAccess')).not.toBeInTheDocument();
    expect(screen.getByText('QueryBuilder.NoRowsDescription')).toBeInTheDocument();
  });

  test('asks nothing for a SQL run, which names no source', async () => {
    getTable.mockClear();
    renderArea({ result: EMPTY, meta: SQL_FALLBACK_META });

    await act(async () => {});

    expect(getTable).not.toHaveBeenCalled();
  });

  test('asks nothing for a result that has rows', async () => {
    getTable.mockClear();
    renderArea({ result: AGG_RESULT, meta: { ...AGG_META, source: 'events' } });

    await act(async () => {});

    expect(getTable).not.toHaveBeenCalled();
  });
});
