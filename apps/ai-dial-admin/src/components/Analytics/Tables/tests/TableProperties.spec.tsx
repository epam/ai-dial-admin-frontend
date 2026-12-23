import { ComponentProps, useEffect } from 'react';

import { GridOptions, GridReadyEvent } from 'ag-grid-community';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import TableColumnPanel from '@/src/components/Analytics/Tables/TableColumnPanel';
import TableProperties from '@/src/components/Analytics/Tables/TableProperties';
import { useLiveColumnsForm } from '@/src/components/Analytics/Tables/use-live-columns-form';
import { useDraftSchemaForm } from '@/src/components/Analytics/Tables/use-draft-schema-form';
import { AnalyticsTablesI18nKey, ButtonsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import {
  AnalyticsTable,
  AnalyticsTableColumn,
  AnalyticsTableType,
  PartitionGranularity,
  TableStatus,
} from '@/src/models/analytics/table';
import { notificationMock } from '@/test-mocks/notification';

// Mock the ellipsis tooltip so labelled values are plain, assertable text.
vi.mock('@epam/ai-dial-ui-kit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-ui-kit')>();
  return {
    ...actual,
    EllipsisTooltip: ({ text }: { text: string }) => <span>{text}</span>,
  };
});

// Exposes the parts of the grid contract TableProperties owns: the header set, the row data, the pinned
// row, the row activation handlers, which rows the delete action hides on, and the highlighted row.
const gridApi = vi.hoisted(() => ({ deselectAll: vi.fn(), setSelected: vi.fn(), setFocusedCell: vi.fn() }));

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({
    rowData,
    columnDefs,
    additionalGridOptions,
    onGridReady,
  }: {
    onGridReady?: (event: GridReadyEvent) => void;
    rowData?: AnalyticsTableColumn[];
    columnDefs?: {
      headerName?: string;
      colId?: string;
      cellRendererParams?: {
        item?: {
          onClick: (column: AnalyticsTableColumn) => void;
          hidden?: (api: unknown, node: unknown) => boolean;
        };
      };
    }[];
    additionalGridOptions?: GridOptions<AnalyticsTableColumn>;
  }) => {
    useEffect(() => {
      onGridReady?.({
        api: {
          deselectAll: gridApi.deselectAll,
          setFocusedCell: gridApi.setFocusedCell,
          getDisplayedRowAtIndex: (index: number) => ({ data: rowData?.[index], rowPinned: null }),
          forEachNode: (callback: (node: unknown) => void) =>
            rowData?.forEach((row, rowIndex) =>
              callback({
                data: row,
                rowIndex,
                setSelected: (value: boolean) => gridApi.setSelected(row.source_name, value),
              }),
            ),
        },
      } as never);
    }, [onGridReady, rowData]);
    const deleteItem = columnDefs?.find((c) => c.cellRendererParams?.item)?.cellRendererParams?.item;
    const cell = (row: AnalyticsTableColumn, colId = 'name'): Record<string, unknown> => ({
      colDef: { field: colId },
      column: { getColId: () => colId },
      data: row,
      node: { rowPinned: null },
    });
    return (
      <div>
        <div>headers: {columnDefs?.map((c) => c.headerName).join('|')}</div>
        <div>columns: {rowData?.length ?? 0}</div>
        <div>pinned: {additionalGridOptions?.pinnedTopRowData?.map((r) => r.name).join('|') ?? 'none'}</div>
        <div>delete column: {String(Boolean(deleteItem))}</div>
        {rowData?.map((row) => (
          <div
            key={row.source_name}
            role="row"
            aria-label={`row ${row.name}`}
            row-index={rowData.indexOf(row)}
            tabIndex={0}
          >
            <span>{row.name}</span>
            <button onClick={() => additionalGridOptions?.onCellClicked?.(cell(row) as never)}>click {row.name}</button>
            <button onClick={() => additionalGridOptions?.onCellClicked?.(cell(row, 'actionsColumn') as never)}>
              click actions {row.name}
            </button>
            {deleteItem && (
              <button onClick={() => deleteItem.onClick(row)}>
                {deleteItem.hidden?.({}, { data: row, rowPinned: null }) ? 'no delete' : 'delete'} {row.name}
              </button>
            )}
          </div>
        ))}
        {additionalGridOptions?.pinnedTopRowData?.map((row) => (
          <button
            key={row.name}
            onClick={() =>
              additionalGridOptions?.onCellClicked?.({ ...cell(row), node: { rowPinned: 'top' } } as never)
            }
          >
            click pinned {row.name}
          </button>
        ))}
      </div>
    );
  },
}));

// The draft-schema surface's own behavior (completeness gating, column/key controls) is covered in
// DraftSchemaEditor.spec.tsx; here we only assert TableProperties renders it for a non-active table.
vi.mock('@/src/components/Analytics/Tables/DraftSchemaEditor', () => ({
  default: () => <div>draft-schema-editor</div>,
}));

const table = (overrides: Partial<AnalyticsTable> = {}): AnalyticsTable => ({
  name: 'dial_usage_log',
  type: AnalyticsTableType.Source,
  status: TableStatus.Active,
  columns: [],
  ...overrides,
});

const column = (name: string, extra: Partial<AnalyticsTableColumn> = {}): AnalyticsTableColumn => ({
  source_name: name,
  name,
  type: AnalyticsFieldType.String,
  ...extra,
});

// TableProperties only forwards `draft` to the mocked DraftSchemaEditor, so a bare stub is enough here;
// the form's own behavior is covered by use-draft-schema-form's and DraftSchemaEditor's specs.
const draftStub = {} as ReturnType<typeof useDraftSchemaForm>;

type HarnessProps = Partial<Omit<ComponentProps<typeof TableProperties>, 'live' | 'table'>> & {
  tbl: AnalyticsTable;
  canChangeSensitive?: boolean;
  onLive?: (live: ReturnType<typeof useLiveColumnsForm>) => void;
};

const Harness = ({ tbl, onLive, canChangeSensitive = true, ...props }: HarnessProps) => {
  const live = useLiveColumnsForm(tbl.columns);
  onLive?.(live);
  const keyedEnrichments = props.keyedEnrichments ?? {};
  const canModify = props.canModify ?? true;
  return (
    <>
      <TableProperties
        table={tbl}
        grainKeyRow={null}
        draft={draftStub}
        live={live}
        keyedEnrichments={{}}
        canModify
        {...props}
      />
      <TableColumnPanel
        table={tbl}
        live={live}
        keyedEnrichments={keyedEnrichments}
        canModify={canModify}
        canChangeSensitive={canChangeSensitive}
      />
    </>
  );
};

const renderProperties = (tbl: AnalyticsTable, props?: Omit<HarnessProps, 'tbl'>) =>
  render(<Harness tbl={tbl} {...props} />);

const panel = (name: AnalyticsTablesI18nKey) => screen.queryByRole('region', { name });

describe('TableProperties columns grid', () => {
  test('lists the columns in the documented order', () => {
    renderProperties(table());

    expect(screen.getByText(/^headers:/)).toHaveTextContent(
      [
        AnalyticsTablesI18nKey.ColumnName,
        AnalyticsTablesI18nKey.DisplayName,
        AnalyticsTablesI18nKey.Description,
        AnalyticsTablesI18nKey.Type,
        AnalyticsTablesI18nKey.Tag,
        AnalyticsTablesI18nKey.Nullable,
        AnalyticsTablesI18nKey.Sensitive,
      ].join('|'),
    );
  });

  // The label had no translation and rendered as its own key on four surfaces; the value is what the
  // pipeline pages call the same relation.
  test('labels an enrichment source table Source', () => {
    renderProperties(table({ name: 'order_flags', type: AnalyticsTableType.Enrichment, source_table: 'orders' }));

    expect(screen.getByText(AnalyticsTablesI18nKey.SourceTable)).toBeInTheDocument();
  });

  test('pins the grain-key row it is given atop the grid', () => {
    renderProperties(table({ name: 'order_flags', type: AnalyticsTableType.Enrichment, source_table: 'orders' }), {
      grainKeyRow: { source_name: 'order_id', name: 'order_id', type: AnalyticsFieldType.Uuid },
    });

    expect(screen.getByText('pinned: order_id')).toBeInTheDocument();
  });

  test('offers the delete column, Add column and the panel to a viewer who may modify the table', () => {
    renderProperties(table({ columns: [column('a')] }));

    expect(screen.getByText('delete column: true')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeInTheDocument();
  });

  test('offers none of them to a viewer who may not modify the table', async () => {
    const user = userEvent.setup();
    renderProperties(table({ columns: [column('a')] }), { canModify: false });

    expect(screen.getByText('delete column: false')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'click a' }));
    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
  });

  test('hides the delete action on columns the service refuses to drop and on the pinned row', () => {
    renderProperties(
      table({
        ordering_key: ['a'],
        partition_by: { column: 'p', granularity: PartitionGranularity.Day },
        identity_column: 'i',
        version_column: 'v',
        columns: [column('a'), column('p'), column('i'), column('v'), column('k'), column('free')],
      }),
      { keyedEnrichments: { k: 'enriched' } },
    );

    ['a', 'p', 'i', 'v', 'k'].forEach((name) => expect(screen.getByText(`no delete ${name}`)).toBeInTheDocument());
    expect(screen.getByText('delete free')).toBeInTheDocument();
  });

  test('a delete action stages the drop without opening the panel', async () => {
    const user = userEvent.setup();
    renderProperties(table({ columns: [column('a'), column('b')] }));

    await user.click(screen.getByRole('button', { name: 'delete b' }));

    expect(screen.getByText('columns: 1')).toBeInTheDocument();
    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
  });
});

describe('TableProperties details panel', () => {
  const renderWithColumns = (props?: Omit<HarnessProps, 'tbl'>) =>
    renderProperties(table({ columns: [column('a', { tag: 'old' }), column('b')] }), props);

  test('activating a row opens the panel for it and marks the row selected', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    await user.click(screen.getByRole('button', { name: 'click a' }));

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /ColumnName/ })).toHaveValue('a');
    expect(gridApi.setSelected).toHaveBeenLastCalledWith('a', true);
    expect(screen.getByText('b')).toBeInTheDocument();
  });

  test('Enter on a focused row opens it and other keys do not', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    screen.getByRole('row', { name: 'row a' }).focus();
    await user.keyboard('{ArrowDown}');
    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();

    screen.getByRole('row', { name: 'row b' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('textbox', { name: /ColumnName/ })).toHaveValue('b');
  });

  test('Enter on a control inside a row does not open the panel', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    screen.getByRole('button', { name: 'delete b' }).focus();
    await user.keyboard('{Enter}');

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
  });

  test('a click in the actions column opens nothing', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    await user.click(screen.getByRole('button', { name: 'click actions a' }));

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
  });

  test('the pinned grain-key row opens no panel', async () => {
    const user = userEvent.setup();
    renderWithColumns({ grainKeyRow: column('order_id') });

    await user.click(screen.getByRole('button', { name: 'click pinned order_id' }));

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
  });

  test('activating another row replaces the panel and drops unapplied edits', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    await user.click(screen.getByRole('button', { name: 'click a' }));
    await user.type(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.DisplayName }), 'typed');
    await user.click(screen.getByRole('button', { name: 'click b' }));

    expect(screen.getByRole('textbox', { name: /ColumnName/ })).toHaveValue('b');
    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.DisplayName })).toHaveValue('');
  });

  test('Apply writes the edit to the working copy and closes the panel', async () => {
    const user = userEvent.setup();
    let live: ReturnType<typeof useLiveColumnsForm> | undefined;
    renderWithColumns({ onLive: (value) => (live = value) });

    await user.click(screen.getByRole('button', { name: 'click a' }));
    await user.type(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.DisplayName }), 'Alpha');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Apply }));

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
    expect(live?.patch).toEqual({ update: [{ name: 'a', display_name: 'Alpha' }] });
  });

  test('Delete in the panel stages the drop and closes it', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    await user.click(screen.getByRole('button', { name: 'click a' }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Delete }));

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
    expect(screen.getByText('columns: 1')).toBeInTheDocument();
  });

  test('a column that cannot be dropped offers no Delete in its panel', async () => {
    const user = userEvent.setup();
    renderProperties(table({ ordering_key: ['a'], columns: [column('a')] }));

    await user.click(screen.getByRole('button', { name: 'click a' }));

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();
  });

  test('a column that keys an enrichment locks its name and names the enrichment', async () => {
    const user = userEvent.setup();
    renderProperties(table({ columns: [column('k')] }), { keyedEnrichments: { k: 'enriched' } });

    await user.click(screen.getByRole('button', { name: 'click k' }));

    expect(screen.getByRole('textbox', { name: /ColumnName/ })).toBeDisabled();
    expect(screen.getByText(AnalyticsTablesI18nKey.ColumnKeysEnrichment)).toBeInTheDocument();
  });

  test('the sensitive switch is locked without the clearance', async () => {
    const user = userEvent.setup();
    renderWithColumns({ canChangeSensitive: false });

    await user.click(screen.getByRole('button', { name: 'click a' }));

    expect(screen.getByRole('switch', { name: /Sensitive/ })).toBeDisabled();
  });

  test('Cancel closes the panel and returns to an unchanged table', async () => {
    const user = userEvent.setup();
    let live: ReturnType<typeof useLiveColumnsForm> | undefined;
    renderWithColumns({ onLive: (value) => (live = value) });

    await user.click(screen.getByRole('button', { name: 'click a' }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(panel(AnalyticsTablesI18nKey.ColumnDetailsTitle)).toBeNull();
    expect(live?.isChanged).toBe(false);
  });

  test('closing the panel clears the row selection and returns focus to that row', async () => {
    const user = userEvent.setup();
    renderWithColumns();

    await user.click(screen.getByRole('button', { name: 'click a' }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(gridApi.setFocusedCell).toHaveBeenCalledWith(0, 'name');
    expect(gridApi.deselectAll).toHaveBeenCalled();
  });
});

describe('TableProperties add column panel', () => {
  test('Add column opens an empty panel beside the grid', async () => {
    const user = userEvent.setup();
    renderProperties(table({ columns: [column('a')] }));

    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle }));

    expect(screen.getAllByText(AnalyticsTablesI18nKey.AddColumnTitle).length).toBeGreaterThan(0);
    expect(panel(AnalyticsTablesI18nKey.AddColumnTitle)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /ColumnName/ })).toHaveValue('');
    expect(screen.getByText('columns: 1')).toBeInTheDocument();
  });

  test('Add appends the column, closes the panel and says where it appears', async () => {
    const user = userEvent.setup();
    let live: ReturnType<typeof useLiveColumnsForm> | undefined;
    renderProperties(table({ columns: [column('a')] }), { onLive: (value) => (live = value) });

    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle }));
    await user.type(screen.getByRole('textbox', { name: /ColumnName/ }), 'fresh');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Add }));

    expect(panel(AnalyticsTablesI18nKey.AddColumnTitle)).toBeNull();
    expect(screen.getByText('columns: 2')).toBeInTheDocument();
    expect(live?.patch?.add?.[0]).toMatchObject({ source_name: 'fresh', name: 'fresh' });
    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({
        title: AnalyticsTablesI18nKey.ColumnAdded,
        description: AnalyticsTablesI18nKey.ColumnAddedDescription,
      }),
    );
  });

  test('a name used by a deleted column is still taken', async () => {
    const user = userEvent.setup();
    renderProperties(table({ columns: [column('a'), column('b')] }));

    await user.click(screen.getByRole('button', { name: 'delete a' }));
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle }));
    await user.type(screen.getByRole('textbox', { name: /ColumnName/ }), 'a');

    expect(screen.getByText(ErrorI18nKey.KeyValueExists)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Add })).toBeDisabled();
  });

  test('Cancel adds nothing', async () => {
    const user = userEvent.setup();
    let live: ReturnType<typeof useLiveColumnsForm> | undefined;
    renderProperties(table({ columns: [column('a')] }), { onLive: (value) => (live = value) });

    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle }));
    await user.type(screen.getByRole('textbox', { name: /ColumnName/ }), 'fresh');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(panel(AnalyticsTablesI18nKey.AddColumnTitle)).toBeNull();
    expect(live?.isChanged).toBe(false);
  });
});

describe('TableProperties description', () => {
  test('an active table shows its description between the summary and the columns', () => {
    renderProperties(table({ description: 'Hash of the end user.' }));

    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.Description })).toHaveValue(
      'Hash of the end user.',
    );
  });

  test('the description is read-only', () => {
    renderProperties(table({ description: 'Hash of the end user.' }));

    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.Description })).toHaveAttribute('readonly');
  });

  test('a viewer who may not modify the table reads the description as plain text', () => {
    renderProperties(table({ description: 'Hash of the end user.' }), { canModify: false });

    expect(screen.queryByRole('textbox', { name: AnalyticsTablesI18nKey.Description })).toBeNull();
    expect(screen.getByText('Hash of the end user.')).toBeInTheDocument();
  });

  test('a table with no description shows none', () => {
    renderProperties(table());

    expect(screen.queryByText(AnalyticsTablesI18nKey.Description)).toBeNull();
  });

  test('a draft table leaves its description to the detail view', () => {
    renderProperties(table({ status: TableStatus.Pending, description: 'Hash of the end user.' }));

    expect(screen.queryByText('Hash of the end user.')).toBeNull();
  });
});

describe('TableProperties schema metadata', () => {
  test('an active source table shows its ordering key, partition column, and granularity', () => {
    renderProperties(
      table({
        ordering_key: ['event_id', 'request_time'],
        partition_by: { column: 'request_time', granularity: PartitionGranularity.Day },
      }),
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.OrderingKey)).toBeInTheDocument();
    expect(screen.getByText('event_id, request_time')).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.PartitionColumn)).toBeInTheDocument();
    expect(screen.getByText('request_time')).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.Granularity)).toBeInTheDocument();
    expect(screen.getByText('Day')).toBeInTheDocument();
  });

  test('an active source table with no partition hides partition column and granularity', () => {
    renderProperties(table({ ordering_key: ['event_id'] }));

    expect(screen.getByText(AnalyticsTablesI18nKey.OrderingKey)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.PartitionColumn)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.Granularity)).not.toBeInTheDocument();
  });

  test('an active source table shows its declared scan-metadata pair', () => {
    renderProperties(
      table({
        // Distinct from both pair values so each assertion below matches exactly one node.
        ordering_key: ['total'],
        identity_column: 'event_id',
        version_column: 'request_time',
      }),
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.IdentityColumn)).toBeInTheDocument();
    expect(screen.getByText('event_id')).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.VersionColumn)).toBeInTheDocument();
    expect(screen.getByText('request_time')).toBeInTheDocument();
  });

  test('a source declaring no scan metadata shows neither label and states that it is not scannable', () => {
    renderProperties(table({ ordering_key: ['event_id'] }));

    expect(screen.queryByText(AnalyticsTablesI18nKey.IdentityColumn)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.VersionColumn)).not.toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.NotScannable)).toBeInTheDocument();
  });

  test('a source declaring the pair, or either member, makes no not-scannable statement', () => {
    const { unmount } = renderProperties(
      table({ ordering_key: ['total'], identity_column: 'event_id', version_column: 'request_time' }),
    );
    expect(screen.queryByText(AnalyticsTablesI18nKey.NotScannable)).not.toBeInTheDocument();
    unmount();

    renderProperties(table({ ordering_key: ['event_id'], version_column: 'request_time' }));
    expect(screen.queryByText(AnalyticsTablesI18nKey.NotScannable)).not.toBeInTheDocument();
  });

  test('an enrichment makes no not-scannable statement', () => {
    renderProperties(table({ name: 'order_flags', type: AnalyticsTableType.Enrichment, source_table: 'orders' }));

    expect(screen.queryByText(AnalyticsTablesI18nKey.NotScannable)).not.toBeInTheDocument();
  });

  test('a source declaring only one member shows that one and omits the other', () => {
    renderProperties(table({ ordering_key: ['event_id'], version_column: 'request_time' }));

    expect(screen.getByText(AnalyticsTablesI18nKey.VersionColumn)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.IdentityColumn)).not.toBeInTheDocument();
  });

  test('a system scan-metadata column absent from the columns grid still renders in the summary', () => {
    renderProperties(
      table({
        ordering_key: ['event_id'],
        identity_column: 'event_id',
        // A `_`-prefixed system column: legitimately not among `columns`.
        version_column: '_ingested_at',
        columns: [{ source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid }],
      }),
    );

    expect(screen.getByText('_ingested_at')).toBeInTheDocument();
    expect(screen.getByText('columns: 1')).toBeInTheDocument();
  });

  test('an active enrichment table shows its grain key', () => {
    renderProperties(
      table({
        name: 'order_flags',
        type: AnalyticsTableType.Enrichment,
        source_table: 'orders',
        grain: { grain_key: 'order_id' },
      }),
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.GrainKey)).toBeInTheDocument();
    expect(screen.getByText('order_id')).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.OrderingKey)).not.toBeInTheDocument();
  });

  // The summary is where a key is read rather than chosen, so it carries the same explanations the draft
  // surface does — minus the group note, whose point is that the values can still be set.
  test('an active source table explains every summarized key', () => {
    renderProperties(
      table({
        ordering_key: ['event_id'],
        partition_by: { column: 'request_time', granularity: PartitionGranularity.Day },
        identity_column: 'event_id',
        version_column: 'request_time',
      }),
    );

    [
      AnalyticsTablesI18nKey.OrderingKeyHint,
      AnalyticsTablesI18nKey.PartitionColumnHint,
      AnalyticsTablesI18nKey.GranularityHint,
      AnalyticsTablesI18nKey.IdentityColumnHint,
      AnalyticsTablesI18nKey.VersionColumnHint,
    ].forEach((hint) => expect(screen.getByRole('button', { name: hint })).toBeInTheDocument());
    expect(screen.queryByText(AnalyticsTablesI18nKey.KeysNote)).toBeNull();
  });

  test('an active enrichment table explains its grain key', () => {
    renderProperties(
      table({
        name: 'order_flags',
        type: AnalyticsTableType.Enrichment,
        source_table: 'orders',
        grain: { grain_key: 'order_id' },
      }),
    );

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.GrainKeyHint })).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.KeysNote)).toBeNull();
  });

  test('an active enrichment table names the source table it enriches', () => {
    renderProperties(
      table({
        name: 'order_flags',
        type: AnalyticsTableType.Enrichment,
        source_table: 'orders',
        grain: { grain_key: 'order_id' },
      }),
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.SourceTable)).toBeInTheDocument();
    expect(screen.getByText('orders')).toBeInTheDocument();
  });

  test('a draft enrichment table names its source table and shows no grain key', () => {
    renderProperties(
      table({
        name: 'order_flags',
        type: AnalyticsTableType.Enrichment,
        status: TableStatus.Pending,
        source_table: 'orders',
      }),
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.SourceTable)).toBeInTheDocument();
    expect(screen.getByText('orders')).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.GrainKey)).not.toBeInTheDocument();
  });

  test('a source table shows no source-table value, since it enriches nothing', () => {
    renderProperties(table({ ordering_key: ['event_id'] }));

    expect(screen.queryByText(AnalyticsTablesI18nKey.SourceTable)).not.toBeInTheDocument();
  });

  test('a PENDING table does not show the read-only metadata row (the draft editor covers it)', () => {
    renderProperties(table({ status: TableStatus.Pending, ordering_key: ['event_id'] }));

    expect(screen.queryByText(AnalyticsTablesI18nKey.OrderingKey)).not.toBeInTheDocument();
  });
});

describe('TableProperties lifecycle status', () => {
  test('an ACTIVE table shows the columns grid rather than the draft editor', () => {
    renderProperties(table({ status: TableStatus.Active }));

    expect(screen.getByText(/^columns:/)).toBeInTheDocument();
    expect(screen.queryByText('draft-schema-editor')).not.toBeInTheDocument();
  });

  test('a PENDING table shows the draft schema editor rather than the columns grid', () => {
    renderProperties(table({ status: TableStatus.Pending }));

    expect(screen.getByText('draft-schema-editor')).toBeInTheDocument();
    expect(screen.queryByText(/^columns:/)).not.toBeInTheDocument();
  });

  test('a FAILED table also shows the draft schema editor', () => {
    renderProperties(table({ status: TableStatus.Failed }));

    expect(screen.getByText('draft-schema-editor')).toBeInTheDocument();
  });
});
