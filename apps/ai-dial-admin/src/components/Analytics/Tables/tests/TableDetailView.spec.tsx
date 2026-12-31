import { appContextMock } from '@/test-mocks/app-context';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { GridOptions } from 'ag-grid-community';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  defineTableSchema,
  getTable,
  getTables,
  getTableAccess,
  saveTableSchemaDraft,
  updateTable,
  updateTableSchema,
} from '@/src/app/[lang]/tables/actions';
import TableDetailView from '@/src/components/Analytics/Tables/TableDetailView';
import {
  ActionMenuOperationI18nKey,
  AnalyticsTableAccessI18nKey,
  AnalyticsTablesI18nKey,
  ButtonsI18nKey,
  EntitiesI18nKey,
  TabsI18nKey,
} from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { ApplicationRoute } from '@/src/types/routes';
import {
  AnalyticsTable,
  AnalyticsTableColumn,
  AnalyticsTableType,
  PartitionGranularity,
  TableStatus,
} from '@/src/models/analytics/table';

// The view is only reachable with analytics on in practice, so that is the default here; the flag-off
// case is asserted explicitly below.
const featureFlags = { analyticsEnabled: true };
beforeEach(() => {
  appContextMock.use(() => ({ featureFlags }));
});

// The Audit tab's own contract (the projected entity, the view and the view mode it hands EntityAudit)
// is covered in TableAudit.spec.tsx; here it stands in for "the activities list rendered", and its
// absence stands in for "no analytics activity request issued".
const auditPropsSpy = vi.fn();
vi.mock('@/src/components/Analytics/Tables/TableAudit', () => ({
  default: (props: { table: AnalyticsTable }) => {
    auditPropsSpy(props);
    return <div>table-audit</div>;
  },
}));

// Monaco is heavy and not meaningful in jsdom — assert on the value/onChange contract instead. The
// read-only document view and an editable mount (Add-rows, the draft editor) can be on screen in the
// same tree, so `options.readOnly` — forwarded by EntityJsonEditor — is the only thing that tells them
// apart; hence the distinct label, with `rows-json` kept on the editable mount so the existing Add-rows
// assertions keep finding it unchanged.
vi.mock('@/src/components/Common/JsonEditorBase/JsonEditorBase', () => ({
  default: ({
    value,
    onChange,
    options,
  }: {
    value?: string;
    onChange: (v?: string) => void;
    options?: { readOnly?: boolean };
  }) => (
    <textarea
      aria-label={options?.readOnly ? 'definition-json' : 'rows-json'}
      readOnly={options?.readOnly}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

vi.mock('@/src/app/[lang]/tables/actions');
// Mock the ellipsis tooltip so the delete confirmation's Name value is plain, assertable text.
vi.mock('@epam/ai-dial-ui-kit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-ui-kit')>();
  return {
    ...actual,
    EllipsisTooltip: ({ text }: { text: string }) => <span>{text}</span>,
  };
});

const permissions = {
  canCreate: true,
  canDelete: true,
  canManageRoles: true,
  canWrite: true,
  canModify: true,
  isRowsRestricted: false,
  isColumnsRestricted: false,
};
vi.mock('@/src/hooks/use-analytics-table-permissions', () => ({
  useAnalyticsTablePermissions: () => permissions,
}));

// The Access tab's data and its own behavior are covered in use-table-access.spec and AccessTab.spec; here
// the hook reports whether the tab is offered, and the tab itself stands in for "the access tab rendered".
const accessState = { isTabOffered: true };
const useTableAccessSpy = vi.fn();
vi.mock('@/src/components/Analytics/Tables/access/use-table-access', () => ({
  useTableAccess: (...args: unknown[]) => {
    useTableAccessSpy(...args);
    return accessState;
  },
}));
vi.mock('@/src/components/Analytics/Tables/access/AccessTab', () => ({
  default: ({ panel }: { panel: { openRole: (role: string) => void } }) => (
    <div>
      <span>access-tab</span>
      <button onClick={() => panel.openRole('team-x')}>open team-x</button>
      <button onClick={() => panel.openRole('team-y')}>open team-y</button>
    </div>
  ),
}));
vi.mock('@/src/components/Analytics/Tables/access/RolePanel', () => ({
  default: ({ role, onClose }: { role: string; onClose: () => void }) => (
    <section aria-label="role panel">
      <span>{role}</span>
      <button onClick={onClose}>close panel</button>
    </section>
  ),
}));

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({
    rowData,
    columnDefs,
    additionalGridOptions,
  }: {
    rowData?: AnalyticsTableColumn[];
    columnDefs?: {
      headerName?: string;
      cellRendererParams?: {
        item?: { id: string; label: string; onClick: (row: AnalyticsTableColumn) => void; hidden?: Function };
      };
    }[];
    additionalGridOptions?: GridOptions<AnalyticsTableColumn>;
  }) => {
    const deleteItem = columnDefs?.find((c) => c.cellRendererParams?.item)?.cellRendererParams?.item;
    return (
      <div>
        <div>headers: {columnDefs?.map((c) => c.headerName).join('|')}</div>
        <div>columns: {rowData?.length ?? 0}</div>
        <div>pinned: {additionalGridOptions?.pinnedTopRowData?.map((r) => r.name).join('|') ?? 'none'}</div>
        <div>
          pinned type/tag:{' '}
          {additionalGridOptions?.pinnedTopRowData
            ?.map((r) => `${r.type || '(none)'}/${r.tag || '(none)'}`)
            .join('|') ?? 'none'}
        </div>
        {rowData?.map((row) => (
          <div key={row.name} aria-label={`row-${row.name}`}>
            <button
              onClick={() =>
                additionalGridOptions?.onCellClicked?.({
                  colDef: { field: 'name' },
                  column: { getColId: () => 'name' },
                  data: row,
                  node: { rowPinned: null },
                } as never)
              }
            >
              {`${row.name}:open`}
            </button>
            {deleteItem && !deleteItem.hidden?.({}, { data: row }) && (
              <button onClick={() => deleteItem.onClick(row)}>{`${row.name}:${deleteItem.label}`}</button>
            )}
          </div>
        ))}
      </div>
    );
  },
}));

// The draft-schema surface's own behavior (completeness gating, column/key controls) is covered in
// DraftSchemaEditor.spec.tsx; here we only assert TableDetailView renders it for a non-active table.
// The button is a control that calls the same `draft.update` prop a real column edit would, since an
// inert stand-in cannot drive a form edit and the changed-entity header needs one to swap into view.
vi.mock('@/src/components/Analytics/Tables/DraftSchemaEditor', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: ({ draft }: any) => (
    <>
      <span>draft-schema-editor</span>
      <button
        type="button"
        onClick={() =>
          // Appends rather than replaces, so a table whose ordering key already names an existing
          // column keeps referencing a valid one.
          draft.update('columns', [
            ...draft.form.columns,
            {
              id: 'edited-column',
              source_name: 'edited_column',
              name: 'edited_column',
              type: AnalyticsFieldType.String,
              element_type: '',
              enum_values: [],
              tag: '',
              display_name: '',
              description: '',
              nullable: false,
              sensitive: false,
            },
          ])
        }
      >
        edit-column-form
      </button>
    </>
  ),
}));

// Defaults to ACTIVE so the permission-gating tests below exercise the live (add-rows/add-columns) surface;
// the lifecycle-status tests at the bottom override `status` explicitly.
const table = (overrides: Partial<AnalyticsTable> = {}): AnalyticsTable => ({
  name: 'dial_usage_log',
  type: AnalyticsTableType.Source,
  status: TableStatus.Active,
  columns: [],
  ...overrides,
});

const setPerms = (over: Partial<typeof permissions>) =>
  Object.assign(
    permissions,
    {
      canCreate: false,
      canDelete: false,
      canManageRoles: false,
      canWrite: false,
      canModify: false,
      isRowsRestricted: false,
      isColumnsRestricted: false,
    },
    over,
  );

beforeEach(() => {
  vi.clearAllMocks();
  featureFlags.analyticsEnabled = true;
  Object.assign(permissions, {
    canCreate: true,
    canDelete: true,
    canManageRoles: true,
    canWrite: true,
    canModify: true,
    isRowsRestricted: false,
    isColumnsRestricted: false,
  });
  Object.assign(accessState, { isTabOffered: true });
  // An enrichment table looks up its source table (see TableDetailView's grain-key-metadata effect);
  // default to none found so tests that don't care about it aren't broken by an unhandled promise.
  vi.mocked(getTable).mockResolvedValue({ success: false, status: 500 });
  vi.mocked(getTables).mockResolvedValue({ success: true, response: [] });
  // The Connect panel reads the table's access lists on open; default to none so tests that only
  // exercise the header aren't tripped by an unhandled promise.
  vi.mocked(getTableAccess).mockResolvedValue({
    success: true,
    response: { generation: 0, roles: {}, ineffective_grants: [] },
  });
});

describe('TableDetailView action gating', () => {
  test('an admin with full permissions gets Delete table and Connect in the header and Add column above the grid', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeInTheDocument();
  });

  test('the header offers no way to insert rows by hand', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByRole('button', { name: /AddRows|InsertRows/ })).not.toBeInTheDocument();
  });

  test('the toolbar renders in Delete table, Connect order', () => {
    const { container } = render(
      <TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />,
    );

    const text = container.textContent ?? '';
    const order = [AnalyticsTablesI18nKey.DeleteTable, AnalyticsTablesI18nKey.Connect].map((key) => text.indexOf(key));

    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.every((index) => index >= 0)).toBe(true);
  });

  test('Connect is offered on an active table whatever the viewer may do to it', () => {
    setPerms({});
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
  });

  test('a system table still offers Connect while every mutating action is absent', () => {
    setPerms({});
    render(<TableDetailView name="dial_usage_log" initialTable={table({ system: true })} apiBaseUrl="" flightUri="" />);

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
  });

  test('a not-yet-active table shows Publish in place of Connect and Add column', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Publish })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.Connect })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
  });

  test('write-only capability offers no schema, delete or row-insert action', () => {
    setPerms({ canWrite: true });
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /AddRows/ })).not.toBeInTheDocument();
  });

  test('modify-only capability shows Add column and the grid delete action', () => {
    setPerms({ canModify: true });
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ columns: [{ source_name: 'note', name: 'note', type: AnalyticsFieldType.String }] })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `note:${ActionMenuOperationI18nKey.Delete}` })).toBeInTheDocument();
  });

  test('delete is hidden when the user cannot delete even with edit permissions', () => {
    setPerms({ canWrite: true, canModify: true });
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable })).not.toBeInTheDocument();
  });

  test('a fully-denied user (e.g. a system table) sees no actions but keeps the read-only badge', () => {
    setPerms({});
    render(<TableDetailView name="dial_usage_log" initialTable={table({ system: true })} apiBaseUrl="" flightUri="" />);

    expect(screen.getByText(AnalyticsTablesI18nKey.SystemReadOnly)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
  });

  test('no header action manages access, since that lives in the Access tab', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByRole('button', { name: /manage/i })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) })).toBeInTheDocument();
  });

  test('the delete confirmation names the table being deleted', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable }));

    const dialog = within(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.DeleteConfirmTitle }));
    expect(dialog.getByText(new RegExp(`^${AnalyticsTablesI18nKey.Name}`))).toBeInTheDocument();
    expect(dialog.getByText('dial_usage_log')).toBeInTheDocument();
  });
});

describe('TableDetailView header', () => {
  test('shows the table description under the name and status badge', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ description: 'Raw usage events ingested from blob storage.' })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText('Raw usage events ingested from blob storage.')).toBeInTheDocument();
  });

  // A description is written to be read, so it clamps with a Show more rather than hiding its tail in a
  // tooltip no keyboard reaches.
  test('offers Show more on a description longer than the clamp', () => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(200);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(40);

    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({
          status: TableStatus.Pending,
          description: 'Raw usage events ingested from blob storage, hour by hour.',
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText(ButtonsI18nKey.ShowMore)).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  test('shows the description of a draft table too', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending, description: 'Not materialized yet.' })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText('Not materialized yet.')).toBeInTheDocument();
  });

  test("states the table's kind beside the status badge", () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByText(AnalyticsTablesI18nKey.TypeSource)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.TypeEnrichment)).not.toBeInTheDocument();
  });

  test('states the enrichment kind for an enrichment table', () => {
    render(
      <TableDetailView
        name="order_flags"
        initialTable={table({
          name: 'order_flags',
          type: AnalyticsTableType.Enrichment,
          source_table: 'orders',
          grain: { grain_key: 'order_id' },
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.TypeEnrichment)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.TypeSource)).not.toBeInTheDocument();
  });
});

// The read-only key summary and the columns grid itself now live in TableProperties; their cases moved
// with them to TableProperties.spec.tsx. What stays here is the grain-key row, which TableDetailView
// resolves against the source table before handing it down.
describe('TableDetailView schema metadata', () => {
  test('an active enrichment table pins its grain key as a read-only row atop the columns grid', () => {
    render(
      <TableDetailView
        name="order_flags"
        initialTable={table({
          name: 'order_flags',
          type: AnalyticsTableType.Enrichment,
          source_table: 'orders',
          grain: { grain_key: 'order_id' },
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText('pinned: order_id')).toBeInTheDocument();
  });

  test("backfills the pinned grain-key row's type and tag from the matching column on the source table", async () => {
    vi.mocked(getTable).mockResolvedValue({
      success: true,
      response: table({
        name: 'orders',
        columns: [{ source_name: 'order_id', name: 'order_id', type: AnalyticsFieldType.Uuid, tag: 'identity' }],
      }),
    });

    render(
      <TableDetailView
        name="order_flags"
        initialTable={table({
          name: 'order_flags',
          type: AnalyticsTableType.Enrichment,
          source_table: 'orders',
          grain: { grain_key: 'order_id' },
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(await screen.findByText('pinned type/tag: uuid/identity')).toBeInTheDocument();
  });

  test('falls back to a bare name when the grain key no longer matches any source column', async () => {
    vi.mocked(getTable).mockResolvedValue({ success: true, response: table({ name: 'orders', columns: [] }) });

    render(
      <TableDetailView
        name="order_flags"
        initialTable={table({
          name: 'order_flags',
          type: AnalyticsTableType.Enrichment,
          source_table: 'orders',
          grain: { grain_key: 'stale_column' },
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(await screen.findByText('pinned: stale_column')).toBeInTheDocument();
    expect(screen.getByText('pinned type/tag: (none)/(none)')).toBeInTheDocument();
  });

  test('a source table has no pinned grid row', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByText('pinned: none')).toBeInTheDocument();
  });
});

describe('TableDetailView enrichment tables', () => {
  const enrichment = () =>
    table({ type: AnalyticsTableType.Enrichment, source_table: 'dial_usage_log', grain: { grain_key: 'event_id' } });

  test('offers Connect — the enrichment process writes these rows, but they are readable through the source table', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={enrichment()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
  });

  test('offers no Connect when the payload names no source table, since no runnable query exists', () => {
    const orphan = table({ type: AnalyticsTableType.Enrichment, grain: { grain_key: 'event_id' } });
    render(<TableDetailView name="dial_usage_log" initialTable={orphan} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.Connect })).not.toBeInTheDocument();
  });

  test('still offers the schema and catalog actions, which do apply', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={enrichment()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable })).toBeInTheDocument();
  });
});

describe('TableDetailView Connect', () => {
  const openConnect = async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect }));
    await screen.findByText(AnalyticsTablesI18nKey.ConnectNoWriteRoles);
    return user;
  };

  test('the Connect header button opens the dialog, and closing it returns focus to the button', async () => {
    const user = await openConnect();
    expect(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.ConnectTitle })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toHaveFocus());
  });

  test('a viewer who can write to the table is offered the manual insert', async () => {
    setPerms({ canWrite: true });
    await openConnect();

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.InsertRows })).toBeInTheDocument();
  });

  test('a viewer who cannot write to the table is not offered the manual insert', async () => {
    setPerms({ canWrite: false });
    await openConnect();

    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.InsertRows })).not.toBeInTheDocument();
  });
});

describe('TableDetailView lifecycle status', () => {
  test('an ACTIVE table shows the live grid and the Add column action', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Active })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText(/^columns:/)).toBeInTheDocument();
    expect(screen.queryByText('draft-schema-editor')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeInTheDocument();
  });

  test('a PENDING table shows the draft schema editor and hides the Add column action', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText('draft-schema-editor')).toBeInTheDocument();
    expect(screen.queryByText(/^columns:/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
  });

  test('a FAILED table also shows the draft schema editor', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Failed })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText('draft-schema-editor')).toBeInTheDocument();
  });

  test('the status badge reflects the table status', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByText(AnalyticsTablesI18nKey.StatusPending)).toBeInTheDocument();
  });

  test('a PENDING table shows a header Publish action, disabled until the draft is complete', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending, ordering_key: [] })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Publish })).toBeDisabled();
  });

  test('editing a PENDING table swaps Publish for Save as draft, which an incomplete draft can use', async () => {
    const user = userEvent.setup();
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending, ordering_key: [] })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    await user.click(screen.getByRole('button', { name: 'edit-column-form' }));

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.SaveAsDraft })).toBeEnabled();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Publish })).not.toBeInTheDocument();
  });

  // The column form presents no description or tag-order field, so a metadata PUT from it could never
  // change anything — and since a failed PUT suppresses the schema POST, sending one would only add a new
  // way for this path to fail. The JSON editor's two-request save is covered in TableDraftJsonEditor.spec.
  test('saving a draft from the column form sends the draft request and no metadata request', async () => {
    vi.mocked(saveTableSchemaDraft).mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({
          status: TableStatus.Pending,
          ordering_key: ['event_id'],
          columns: [{ source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid }],
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    await user.click(screen.getByRole('button', { name: 'edit-column-form' }));
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.SaveAsDraft }));

    expect(saveTableSchemaDraft).toHaveBeenCalledWith(
      'dial_usage_log',
      expect.objectContaining({ ordering_key: ['event_id'] }),
    );
    expect(updateTable).not.toHaveBeenCalled();
    expect(defineTableSchema).not.toHaveBeenCalled();
  });

  test('publishing a stored draft from the column form sends the schema request and no metadata request', async () => {
    vi.mocked(defineTableSchema).mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({
          status: TableStatus.Pending,
          ordering_key: ['event_id'],
          columns: [{ source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid }],
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Publish }));
    await user.click(
      within(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.PublishConfirmTitle })).getByRole('button', {
        name: ButtonsI18nKey.Publish,
      }),
    );

    expect(defineTableSchema).toHaveBeenCalledWith(
      'dial_usage_log',
      expect.objectContaining({ ordering_key: ['event_id'] }),
    );
    expect(updateTable).not.toHaveBeenCalled();
    expect(saveTableSchemaDraft).not.toHaveBeenCalled();
  });
});

describe('TableDetailView scan-metadata column guards', () => {
  const nameField = () => screen.getByRole('textbox', { name: /ColumnName/ });
  const sensitiveSwitch = () => screen.getByRole('switch', { name: /Sensitive/ });

  // The ordering key deliberately excludes both pair columns: an ordering-key column is rename-restricted for
  // its own reason, which would mask whether the pair alone restricts a rename (it must not).
  const scannable = () =>
    table({
      ordering_key: ['total'],
      identity_column: 'event_id',
      version_column: 'request_time',
      columns: [
        { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid },
        { source_name: 'request_time', name: 'request_time', type: AnalyticsFieldType.Timestamp },
        { source_name: 'total', name: 'total', type: AnalyticsFieldType.Decimal },
        { source_name: 'note', name: 'note', type: AnalyticsFieldType.String },
      ],
    });

  test('offers no delete action for either scan-metadata column, but keeps it for the others', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={scannable()} apiBaseUrl="" flightUri="" />);

    expect(
      screen.queryByRole('button', { name: `event_id:${ActionMenuOperationI18nKey.Delete}` }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: `request_time:${ActionMenuOperationI18nKey.Delete}` }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `note:${ActionMenuOperationI18nKey.Delete}` })).toBeInTheDocument();
  });

  test('offers no delete action for an ordering-key or partition column', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={{
          ...scannable(),
          columns: [
            ...(scannable().columns ?? []),
            { source_name: 'event_day', name: 'event_day', type: AnalyticsFieldType.Date },
          ],
          partition_by: { column: 'event_day', granularity: PartitionGranularity.Month },
        }}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(
      screen.queryByRole('button', { name: `total:${ActionMenuOperationI18nKey.Delete}` }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: `event_day:${ActionMenuOperationI18nKey.Delete}` }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: `note:${ActionMenuOperationI18nKey.Delete}` })).toBeInTheDocument();
  });

  test('still opens the panel for a scan-metadata column, with the sensitive guard set', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={scannable()} apiBaseUrl="" flightUri="" />);

    await user.click(screen.getByRole('button', { name: 'event_id:open' }));

    // Renaming stays allowed — the backend repoints the stored pair — while `sensitive: true` is refused.
    expect(nameField()).toHaveValue('event_id');
    expect(nameField()).toBeEnabled();
    expect(sensitiveSwitch()).toBeDisabled();
  });

  describe('a column that keys an enrichment', () => {
    const keyedColumns = [
      { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid },
      { source_name: 'note', name: 'note', type: AnalyticsFieldType.String },
    ];
    const activeSource = () => table({ status: TableStatus.Active, columns: keyedColumns });
    const listed: AnalyticsTable = {
      name: 'usage_geo',
      type: AnalyticsTableType.Enrichment,
      source_table: 'dial_usage_log',
    };
    const enrichment: AnalyticsTable = { ...listed, grain: { grain_key: 'event_id' } };

    test('is locked against rename and drop, and the panel names the enrichment that keys on it', async () => {
      const user = userEvent.setup();
      vi.mocked(getTables).mockResolvedValue({ success: true, response: [listed] });
      vi.mocked(getTable).mockResolvedValue({ success: true, response: enrichment });
      render(<TableDetailView name="dial_usage_log" initialTable={activeSource()} apiBaseUrl="" flightUri="" />);

      await act(async () => {});
      expect(
        screen.queryByRole('button', { name: `event_id:${ActionMenuOperationI18nKey.Delete}` }),
      ).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'event_id:open' }));

      expect(nameField()).toBeDisabled();
      expect(screen.getByText(AnalyticsTablesI18nKey.ColumnKeysEnrichment)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: `note:${ActionMenuOperationI18nKey.Delete}` })).toBeInTheDocument();
    });

    test('stays unlocked when the definition of the listed enrichment cannot be read', async () => {
      const user = userEvent.setup();
      vi.mocked(getTables).mockResolvedValue({ success: true, response: [listed] });
      vi.mocked(getTable).mockResolvedValue({ success: false, status: 500 });
      render(<TableDetailView name="dial_usage_log" initialTable={activeSource()} apiBaseUrl="" flightUri="" />);

      await act(async () => {});
      await user.click(screen.getByRole('button', { name: 'event_id:open' }));

      expect(nameField()).toBeEnabled();
      expect(screen.queryByText(AnalyticsTablesI18nKey.ColumnKeysEnrichment)).not.toBeInTheDocument();
    });

    test('stays unlocked when a read throws', async () => {
      const user = userEvent.setup();
      vi.mocked(getTables).mockRejectedValue(new Error('network'));
      render(<TableDetailView name="dial_usage_log" initialTable={activeSource()} apiBaseUrl="" flightUri="" />);

      await act(async () => {});
      await user.click(screen.getByRole('button', { name: 'event_id:open' }));

      expect(nameField()).toBeEnabled();
      expect(screen.queryByText(AnalyticsTablesI18nKey.ColumnKeysEnrichment)).not.toBeInTheDocument();
    });

    test('reads no listing for a draft table', async () => {
      render(
        <TableDetailView
          name="dial_usage_log"
          initialTable={table({ status: TableStatus.Pending, columns: keyedColumns })}
          apiBaseUrl=""
          flightUri=""
        />,
      );

      await act(async () => {});

      expect(getTables).not.toHaveBeenCalled();
    });

    test('stays unlocked when the table listing cannot be read', async () => {
      const user = userEvent.setup();
      vi.mocked(getTables).mockResolvedValue({ success: false, status: 500 });
      render(<TableDetailView name="dial_usage_log" initialTable={activeSource()} apiBaseUrl="" flightUri="" />);

      await act(async () => {});
      await user.click(screen.getByRole('button', { name: 'event_id:open' }));

      expect(nameField()).toBeEnabled();
      expect(screen.queryByText(AnalyticsTablesI18nKey.ColumnKeysEnrichment)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: `event_id:${ActionMenuOperationI18nKey.Delete}` })).toBeInTheDocument();
    });
  });

  test('leaves both guards off for a column outside the pair', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={scannable()} apiBaseUrl="" flightUri="" />);

    await user.click(screen.getByRole('button', { name: 'note:open' }));

    expect(nameField()).toBeEnabled();
    expect(sensitiveSwitch()).toBeEnabled();
  });

  test('a column matching neither member keeps its delete action when the table declares no pair', () => {
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({
          columns: [{ source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid }],
        })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    expect(screen.getByRole('button', { name: `event_id:${ActionMenuOperationI18nKey.Delete}` })).toBeInTheDocument();
  });
});

describe('TableDetailView staged column edits', () => {
  const columns: AnalyticsTableColumn[] = [
    { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid },
    { source_name: 'note', name: 'note', type: AnalyticsFieldType.String },
  ];
  const renderLive = () =>
    render(<TableDetailView name="dial_usage_log" initialTable={table({ columns })} apiBaseUrl="" flightUri="" />);

  const saveButton = () => screen.queryByRole('button', { name: ButtonsI18nKey.Save });
  const discardButton = () => screen.queryByRole('button', { name: ButtonsI18nKey.Discard });

  const addColumn = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle }));
    await user.type(screen.getByRole('textbox', { name: /ColumnName/ }), name);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Add }));
  };

  test('adding a column sends nothing and swaps the header for Discard and Save', async () => {
    const user = userEvent.setup();
    renderLive();

    await addColumn(user, 'fresh');

    expect(screen.getByText('columns: 3')).toBeInTheDocument();
    expect(updateTableSchema).not.toHaveBeenCalled();
    expect(saveButton()).toBeInTheDocument();
    expect(discardButton()).toBeInTheDocument();
    [AnalyticsTablesI18nKey.DeleteTable, AnalyticsTablesI18nKey.Connect].forEach((name) =>
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('switch', { name: EntitiesI18nKey.JSONEditor })).not.toBeInTheDocument();
  });

  test('Save sends every staged change as one patch and returns to the usual header', async () => {
    const user = userEvent.setup();
    vi.mocked(updateTableSchema).mockResolvedValue({ success: true });
    vi.mocked(getTable).mockResolvedValue({
      success: true,
      response: table({
        columns: [...columns, { source_name: 'fresh', name: 'fresh', type: AnalyticsFieldType.String }],
      }),
    });
    renderLive();

    await addColumn(user, 'fresh');
    await user.click(screen.getByRole('button', { name: `event_id:${ActionMenuOperationI18nKey.Delete}` }));
    await user.click(saveButton() as HTMLElement);

    expect(await screen.findByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
    expect(updateTableSchema).toHaveBeenCalledOnce();
    expect(updateTableSchema).toHaveBeenCalledWith('dial_usage_log', {
      add: [expect.objectContaining({ source_name: 'fresh', name: 'fresh' })],
      drop: ['event_id'],
    });
    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ title: AnalyticsTablesI18nKey.SchemaUpdated }),
    );
    expect(saveButton()).not.toBeInTheDocument();
    expect(screen.getByText('columns: 3')).toBeInTheDocument();
  });

  test('a refused Save shows the service message and keeps the working copy', async () => {
    const user = userEvent.setup();
    vi.mocked(updateTableSchema).mockResolvedValue({ success: false, status: 422, errorMessage: 'column exists' });
    renderLive();

    await addColumn(user, 'fresh');
    await user.click(saveButton() as HTMLElement);

    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: AnalyticsTablesI18nKey.ActionFailed, description: 'column exists' }),
      ),
    );
    expect(saveButton()).toBeInTheDocument();
    expect(screen.getByText('columns: 3')).toBeInTheDocument();
  });

  test('Discard, once confirmed, restores the stored columns and the usual header', async () => {
    const user = userEvent.setup();
    renderLive();

    await addColumn(user, 'fresh');
    await user.click(discardButton() as HTMLElement);
    const buttons = screen.getAllByRole('button', { name: ButtonsI18nKey.Discard });
    await user.click(buttons[buttons.length - 1]);

    expect(screen.getByText('columns: 2')).toBeInTheDocument();
    expect(saveButton()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
    expect(updateTableSchema).not.toHaveBeenCalled();
  });

  test('deleting an added column again leaves the usual header', async () => {
    const user = userEvent.setup();
    renderLive();

    await addColumn(user, 'fresh');
    await user.click(screen.getByRole('button', { name: `fresh:${ActionMenuOperationI18nKey.Delete}` }));

    expect(saveButton()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
  });

  test('the working copy survives a visit to another tab', async () => {
    const user = userEvent.setup();
    renderLive();

    await addColumn(user, 'fresh');
    await user.click(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) }));
    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Properties }));

    expect(screen.getByText('columns: 3')).toBeInTheDocument();
    expect(saveButton()).toBeInTheDocument();
  });

  test('a viewer who cannot modify the table is offered no staging', () => {
    setPerms({ canDelete: true });
    renderLive();

    expect(screen.queryByRole('button', { name: AnalyticsTablesI18nKey.AddColumnTitle })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: `note:${ActionMenuOperationI18nKey.Delete}` })).not.toBeInTheDocument();
    expect(saveButton()).not.toBeInTheDocument();
  });
});

describe('TableDetailView tabs', () => {
  const renderView = (overrides: Partial<AnalyticsTable> = {}) =>
    render(<TableDetailView name="dial_usage_log" initialTable={table(overrides)} apiBaseUrl="" flightUri="" />);

  test('opens an ACTIVE table with Properties selected and the columns grid beneath the strip', () => {
    renderView({ status: TableStatus.Active });

    expect(screen.getByRole('tab', { name: TabsI18nKey.Properties })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: TabsI18nKey.Audit })).toBeInTheDocument();
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Properties);
    expect(screen.getByText(/^columns:/)).toBeInTheDocument();
    expect(screen.queryByText('table-audit')).not.toBeInTheDocument();
  });

  // A table that was never materialized has no audit history to show, so the tab is not offered at all
  // rather than offered empty — and the unmounted TableAudit is what "no activity request" means here.
  test('renders no tab strip, no Audit tab and no activity request on a PENDING table', () => {
    renderView({ status: TableStatus.Pending });

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: TabsI18nKey.Audit })).not.toBeInTheDocument();
    expect(screen.queryByText('table-audit')).not.toBeInTheDocument();
    expect(auditPropsSpy).not.toHaveBeenCalled();
    // The draft schema editor is the whole body instead, directly beneath the header.
    expect(screen.getByText('draft-schema-editor')).toBeInTheDocument();
  });

  // The gate is `isActive`, not `!isPending`: a table whose materialization failed, and one whose status
  // the backend does not report, have no more history than one that never started.
  test.each([TableStatus.Failed, undefined])('renders no tab strip for the %s status either', (status) => {
    renderView({ status });

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(auditPropsSpy).not.toHaveBeenCalled();
    expect(screen.getByText('draft-schema-editor')).toBeInTheDocument();
  });

  test('keeps the header and every permitted header action above the tab strip, and shows no description, while Audit is selected', async () => {
    const user = userEvent.setup();
    navigationMock.setPathname(`${ApplicationRoute.AnalyticsTables}/dial_usage_log`);
    renderView({ status: TableStatus.Active, description: 'Raw usage events.' });

    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Audit }));

    const propertiesTab = screen.getByRole('tab', { name: TabsI18nKey.Properties });
    [AnalyticsTablesI18nKey.DeleteTable, AnalyticsTablesI18nKey.Connect].forEach((label) => {
      const action = screen.getByRole('button', { name: label });
      // The action precedes the tab strip in document order — i.e. it is rendered above it, not inside
      // the Properties tab.
      expect(action.compareDocumentPosition(propertiesTab) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
    const header = screen.getByRole('banner');
    expect(within(header).getByText('dial_usage_log')).toBeInTheDocument();
    expect(within(header).getByText(AnalyticsTablesI18nKey.StatusActive)).toBeInTheDocument();
    expect(within(header).getByText(AnalyticsTablesI18nKey.TypeSource)).toBeInTheDocument();
    expect(screen.queryByText('Raw usage events.')).not.toBeInTheDocument();
  });

  test('shows the activities list for the table when the Audit tab is selected on an ACTIVE table', async () => {
    const user = userEvent.setup();
    renderView({ status: TableStatus.Active });

    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Audit }));

    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Audit);
    expect(screen.getByText('table-audit')).toBeInTheDocument();
    expect(auditPropsSpy).toHaveBeenCalledWith(
      expect.objectContaining({ table: expect.objectContaining({ name: 'dial_usage_log' }) }),
    );
    expect(screen.queryByText(/^columns:/)).not.toBeInTheDocument();
  });

  test('offers the Audit tab on an ACTIVE table to a viewer who can neither write nor modify it', async () => {
    const user = userEvent.setup();
    setPerms({});
    renderView({ status: TableStatus.Active });

    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Audit }));

    expect(screen.getByText('table-audit')).toBeInTheDocument();
  });

  // The table is ACTIVE, so the flag alone decides.
  test('renders no tab strip, no Audit tab and no activity request when analytics is disabled', () => {
    featureFlags.analyticsEnabled = false;
    renderView({ status: TableStatus.Active });

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: TabsI18nKey.Audit })).not.toBeInTheDocument();
    expect(screen.queryByText('table-audit')).not.toBeInTheDocument();
    expect(auditPropsSpy).not.toHaveBeenCalled();
    // The Properties body is the whole view instead.
    expect(screen.getByText(/^columns:/)).toBeInTheDocument();
  });
});

// The read-only definition view's own disclosure/copy/read-only behavior used to be covered by a
// standalone wrapper component's own spec; that wrapper is now inlined into this header/body, and its
// cases live here instead. The header control is a `Switch` (see JsonToggle), which renders both a
// `switch`-role wrapper with no accessible name of its own and a real `checkbox`-role input that
// carries the on/off state and the click target — so every query below goes through the checkbox, not
// a button. There is no toolbar heading over the document — the labelled toggle is what names the
// surface — so presence of the read-only editor is asserted through its own mock label
// (`definition-json`, see the JsonEditorBase mock above) rather than a heading.
describe('TableDetailView JSON definition view', () => {
  const jsonToggle = () => screen.getByRole('switch');
  const copyControlName = ButtonsI18nKey.Copy;

  test('is present on an ACTIVE table for a caller with no permissions', () => {
    setPerms({});
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(jsonToggle()).toBeInTheDocument();
    expect(screen.getByText(EntitiesI18nKey.JSONEditor)).toBeInTheDocument();
  });

  test('is present on an ACTIVE table when analytics is disabled', () => {
    featureFlags.analyticsEnabled = false;
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(jsonToggle()).toBeInTheDocument();
  });

  // With analytics off, `isActive` still picks the read-only surface, never the editable draft editor —
  // the latent path a widened body-ternary could otherwise fall through to (design.md D1).
  test('turning the toggle on with analytics disabled shows the read-only document, not the editable draft editor', async () => {
    const user = userEvent.setup();
    featureFlags.analyticsEnabled = false;
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());

    expect(screen.getByLabelText('definition-json')).toBeInTheDocument();
    expect(screen.queryByText(/^columns:/)).not.toBeInTheDocument();
  });

  test('turning the toggle on removes the tab strip and the columns grid and mounts the read-only editor', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText(/^columns:/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('definition-json')).toBeInTheDocument();
  });

  test('turning the toggle off restores the tab strip with the previously selected tab (Audit) still selected', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Audit }));
    await user.click(jsonToggle());
    await user.click(jsonToggle());

    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Audit);
    expect(screen.getByText('table-audit')).toBeInTheDocument();
  });

  // `user.type`/`user.paste` walk through this library's own editable-element check, which reads the
  // native `readOnly` DOM property our mock now forwards (`options.readOnly` — see the mock above) —
  // so this exercises the real wiring, not a hand-rolled substitute for it.
  test('rejects typing and pasting into the read-only document', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());
    const editor = screen.getByLabelText('definition-json') as HTMLTextAreaElement;
    const original = editor.value;

    await user.type(editor, 'broken');
    expect(editor.value).toBe(original);

    await user.paste('also broken');
    expect(editor.value).toBe(original);
  });

  test('the toggle is the last header control, after every action while the JSON view is off', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    [AnalyticsTablesI18nKey.DeleteTable, AnalyticsTablesI18nKey.Connect].forEach((name) => {
      const action = screen.getByRole('button', { name });
      expect(action.compareDocumentPosition(jsonToggle()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });
  });

  test('shows only the copy control and the toggle while the JSON view is on, the copy control first', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());

    [AnalyticsTablesI18nKey.DeleteTable, AnalyticsTablesI18nKey.Connect].forEach((name) =>
      expect(screen.queryByRole('button', { name })).toBeNull(),
    );
    const copy = screen.getByRole('button', { name: copyControlName });
    expect(copy.compareDocumentPosition(jsonToggle()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('offers no copy-definition control while the JSON view is off, including after it has been toggled on and off', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByRole('button', { name: copyControlName })).not.toBeInTheDocument();

    await user.click(jsonToggle());
    await user.click(jsonToggle());

    expect(screen.queryByRole('button', { name: copyControlName })).not.toBeInTheDocument();
  });

  test('offers no copy-definition control on a PENDING table whose own JSON editor is open', async () => {
    const user = userEvent.setup();
    render(
      <TableDetailView
        name="dial_usage_log"
        initialTable={table({ status: TableStatus.Pending })}
        apiBaseUrl=""
        flightUri=""
      />,
    );

    await user.click(jsonToggle());

    expect(screen.queryByRole('button', { name: copyControlName })).not.toBeInTheDocument();
  });

  // `userEvent.click` does not reach `CopyButton`'s icon-only variant in jsdom — established across five
  // isolated probes in `qa/review-batch-4-round-1.md` §1: the event reaches the DOM node and a bare
  // ui-kit `IconButton` responds fine, but `CopyButton`'s own click wiring does not survive the
  // synthetic pointer sequence. `fireEvent.click` is used deliberately here, not as a shortcut around it.
  test('the copy control writes the whole displayed document to the clipboard', async () => {
    const user = userEvent.setup();
    // Spied after `userEvent.setup()`, which installs a clipboard of its own over any earlier stub —
    // same pattern as `ResultValueCell.spec.tsx`.
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());
    const editor = screen.getByLabelText('definition-json') as HTMLTextAreaElement;

    fireEvent.click(screen.getByRole('button', { name: copyControlName }));

    expect(writeText).toHaveBeenCalledWith(editor.value);
  });

  test('hides every table action while the JSON view is on and restores them when it is turned off', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);
    const names = [AnalyticsTablesI18nKey.DeleteTable, AnalyticsTablesI18nKey.Connect];

    names.forEach((name) => expect(screen.getByRole('button', { name })).toBeInTheDocument());

    await user.click(jsonToggle());
    names.forEach((name) => expect(screen.queryByRole('button', { name })).toBeNull());

    await user.click(jsonToggle());
    names.forEach((name) => expect(screen.getByRole('button', { name })).toBeInTheDocument());
  });

  test('offers no Publish, Discard or changed-entity header, and issues no table write, while the toggle is on', async () => {
    const user = userEvent.setup();
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Publish })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Discard })).not.toBeInTheDocument();
    expect(updateTable).not.toHaveBeenCalled();
    expect(defineTableSchema).not.toHaveBeenCalled();
    expect(updateTableSchema).not.toHaveBeenCalled();
  });

  // The draft's own JSON editor (opened via the same toggle, on a non-active table) is the one write path
  // that legitimately runs through this toggle: a successful save materializes the table, and the design
  // requires the reader land back on the live column surface with the toggle off, never on the read-only
  // document view (design.md D1, assumption 2 in aiem-senior-3.1's return).
  test("a successful publish from a saved draft's JSON editor leaves the now-ACTIVE table on its live column surface with the toggle off", async () => {
    const user = userEvent.setup();
    vi.mocked(updateTable).mockResolvedValue({ success: true });
    vi.mocked(defineTableSchema).mockResolvedValue({ success: true });
    const columns = [{ source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid }];
    const pendingTable = table({ status: TableStatus.Pending, ordering_key: ['event_id'], columns });
    // Not an enrichment, so the grain-key lookup effect never calls `getTable`; its only caller here is
    // `reload()`, which this stands in for the backend re-fetch after a successful materialize.
    vi.mocked(getTable).mockResolvedValue({ success: true, response: table({ status: TableStatus.Active, columns }) });

    render(<TableDetailView name="dial_usage_log" initialTable={pendingTable} apiBaseUrl="" flightUri="" />);

    await user.click(jsonToggle());
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Publish }));
    await user.click(
      within(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.PublishConfirmTitle })).getByRole('button', {
        name: ButtonsI18nKey.Publish,
      }),
    );

    expect(await screen.findByText(/^columns:/)).toBeInTheDocument();
    expect(jsonToggle()).not.toBeChecked();
  });
});

describe('TableDetailView Access tab', () => {
  const renderView = (initialTable: AnalyticsTable = table()) =>
    render(<TableDetailView name="dial_usage_log" initialTable={initialTable} apiBaseUrl="" flightUri="" />);

  test('is offered between Properties and Audit', () => {
    renderView();

    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      expect.stringContaining(TabsI18nKey.Properties),
      expect.stringContaining(TabsI18nKey.Access),
      expect.stringContaining(TabsI18nKey.Audit),
    ]);
    expect(screen.getByRole('tab', { name: TabsI18nKey.Access })).toBeInTheDocument();
  });

  test('renders the access tab content when it is selected, keeping the header above it', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) }));

    expect(screen.getByText('access-tab')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
  });

  const openPanel = async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) }));
    await user.click(screen.getByRole('button', { name: 'open team-x' }));
    expect(screen.getByRole('region', { name: 'role panel' })).toHaveTextContent('team-x');

    return user;
  };
  const panel = () => screen.queryByRole('region', { name: 'role panel' });

  test('opens the role panel beside the grid and moves it to another role', async () => {
    const user = await openPanel();
    expect(screen.getByText('access-tab')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'open team-y' }));
    expect(panel()).toHaveTextContent('team-y');

    await user.click(screen.getByRole('button', { name: 'close panel' }));
    expect(panel()).toBeNull();
  });

  test('closes the role panel when the tab changes, also after returning', async () => {
    const user = await openPanel();
    await user.click(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Properties) }));
    expect(panel()).toBeNull();

    await user.click(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) }));
    expect(screen.getByText('access-tab')).toBeInTheDocument();
    expect(panel()).toBeNull();
  });

  test('closes the role panel when the JSON editor is switched on', async () => {
    const user = await openPanel();
    await user.click(screen.getByRole('switch'));

    expect(screen.getByLabelText('definition-json')).toBeInTheDocument();
    expect(panel()).toBeNull();
  });

  test('is not offered when the access read was refused', () => {
    accessState.isTabOffered = false;
    renderView();

    expect(screen.queryByRole('tab', { name: new RegExp(TabsI18nKey.Access) })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: TabsI18nKey.Properties })).toBeInTheDocument();
  });

  test('falls back to Properties when the selected Access tab stops being offered', async () => {
    const user = userEvent.setup();
    const { rerender } = renderView();
    await user.click(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) }));

    accessState.isTabOffered = false;
    rerender(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByText('access-tab')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Properties);
  });

  test('reads the access data only for a viewer who can manage it on an active table with analytics on', () => {
    renderView();
    expect(useTableAccessSpy).toHaveBeenLastCalledWith('dial_usage_log', true);
  });

  test('requests nothing for a viewer who cannot manage access', () => {
    setPerms({ canWrite: true });
    renderView();
    expect(useTableAccessSpy).toHaveBeenLastCalledWith('dial_usage_log', false);
  });

  test('requests nothing for a table that is not active', () => {
    renderView(table({ status: TableStatus.Pending }));
    expect(useTableAccessSpy).toHaveBeenLastCalledWith('dial_usage_log', false);
  });

  test('requests nothing while analytics is off', () => {
    featureFlags.analyticsEnabled = false;
    renderView();
    expect(useTableAccessSpy).toHaveBeenLastCalledWith('dial_usage_log', false);
  });

  test('is still offered on a system table, whose read-side access stays manageable', () => {
    renderView(table({ system: true }));
    expect(screen.getByRole('tab', { name: new RegExp(TabsI18nKey.Access) })).toBeInTheDocument();
  });
});

describe('TableDetailView Rows restricted badge', () => {
  test('is shown in the header when the service reports the viewer confined', () => {
    permissions.isRowsRestricted = true;
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByText(AnalyticsTableAccessI18nKey.RowsRestricted)).toBeInTheDocument();
  });

  test('is absent when the viewer is not confined', () => {
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RowsRestricted)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTableAccessI18nKey.ColumnsRestricted)).not.toBeInTheDocument();
  });
});

describe('TableDetailView Columns restricted badge', () => {
  test('is shown in the header when the service reports the viewer limited to some columns', () => {
    permissions.isColumnsRestricted = true;
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByText(AnalyticsTableAccessI18nKey.ColumnsRestricted)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RowsRestricted)).not.toBeInTheDocument();
  });

  test('stands beside the Rows restricted badge when both limits apply', () => {
    permissions.isRowsRestricted = true;
    permissions.isColumnsRestricted = true;
    render(<TableDetailView name="dial_usage_log" initialTable={table()} apiBaseUrl="" flightUri="" />);

    expect(screen.getByText(AnalyticsTableAccessI18nKey.RowsRestricted)).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTableAccessI18nKey.ColumnsRestricted)).toBeInTheDocument();
  });
});
