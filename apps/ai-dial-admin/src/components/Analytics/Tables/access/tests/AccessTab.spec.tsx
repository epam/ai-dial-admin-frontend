import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GridApi, GridReadyEvent } from 'ag-grid-community';
import { ComponentProps } from 'react';
import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';

import AccessTab from '@/src/components/Analytics/Tables/access/AccessTab';
import { AccessChangeOutcome, AccessStatus } from '@/src/components/Analytics/Tables/access/models';
import { useRolePanel } from '@/src/components/Analytics/Tables/access/use-role-panel';
import { TableAccessState } from '@/src/components/Analytics/Tables/access/use-table-access';
import { buildRoleRows } from '@/src/components/Analytics/Tables/access/utils';
import { tableDetailHref } from '@/src/components/Analytics/Tables/utils';
import AgGridWrapper from '@/src/components/Grid/AgGridWrapper';
import {
  ActionMenuOperationI18nKey,
  BasicI18nKey,
  AnalyticsTableAccessI18nKey as Key,
  QueryChipsI18nKey,
} from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import {
  QueryExprType,
  QueryFilterNode,
  QueryLogicalOperator,
  QueryOperator,
  QueryValueType,
} from '@/src/models/analytics/query';
import {
  AnalyticsTable,
  ColumnSelector,
  IneffectiveGrant,
  IneffectiveGrantReason,
  TableAccessEntry,
  TableGrantKey,
} from '@/src/models/analytics/table';

let gridApi: GridApi;

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: (props: ComponentProps<typeof AgGridWrapper>) => (
    <div style={{ width: 1600, height: 600 }}>
      <AgGridWrapper
        {...props}
        additionalGridOptions={{ ...props.additionalGridOptions, suppressColumnVirtualisation: true }}
        onGridReady={(event: GridReadyEvent) => {
          gridApi = event.api;
          props.onGridReady?.(event);
        }}
      />
    </div>
  ),
}));

const { Get, Read, Write, Modify } = TableGrantKey;

const eq = (name: string, value: string): QueryFilterNode => ({
  op: QueryOperator.Eq,
  args: [
    { type: QueryExprType.Field, name },
    { type: QueryExprType.Value, value_type: QueryValueType.String, value },
  ],
});

const entry = (privileges: TableGrantKey[], over: Partial<TableAccessEntry> = {}): TableAccessEntry => ({
  privileges,
  rows: null,
  columns: null,
  ...over,
});

const ROLES: Record<string, TableAccessEntry> = {
  analysts: entry([Read], { columns: { selector: ColumnSelector.All } }),
  editors: entry([Modify]),
  'ingest-bot': entry([Write], { rows: { filter: eq('region', 'EU') }, columns: ['region'] }),
  'team-x': entry([Read], { rows: { filter: eq('region', 'US') }, columns: ['region'] }),
  'team-y': entry([Get, Read], {
    rows: { filter: { op: QueryLogicalOperator.Or, args: [eq('region', 'EU'), eq('region', 'US')] } },
    columns: { selector: ColumnSelector.NonSensitive },
  }),
};

const COLUMNS = [
  { source_name: 'r', name: 'region', type: AnalyticsFieldType.String },
  { source_name: 'e', name: 'user_email', type: AnalyticsFieldType.String, sensitive: true },
];

const ENRICHMENTS: AnalyticsTable[] = [];

const makeAccess = (
  roles: Record<string, TableAccessEntry> = ROLES,
  warnings: IneffectiveGrant[] = [],
  over: Partial<TableAccessState> = {},
): TableAccessState => ({
  status: AccessStatus.Ready,
  rows: buildRoleRows(roles, warnings),
  roles,
  warnings,
  isTabOffered: true,
  reload: vi.fn(),
  saveEntry: vi.fn(),
  removeRole: vi.fn().mockResolvedValue(AccessChangeOutcome.Done),
  ...over,
});

const Host = ({ access, sourceTable }: { access: TableAccessState; sourceTable?: string }) => {
  const panel = useRolePanel(true);

  return (
    <>
      <AccessTab
        tableName="events"
        columns={COLUMNS}
        enrichments={ENRICHMENTS}
        sourceTable={sourceTable}
        access={access}
        panel={panel}
      />
      <span>{`panel: ${panel.target ? (panel.target.role ?? 'new') : 'closed'}`}</span>
      <button onClick={panel.close}>close-panel</button>
    </>
  );
};

const renderTab = (access = makeAccess(), sourceTable?: string) =>
  render(<Host access={access} sourceTable={sourceTable} />);

const rowOf = (name: string) => screen.findByRole('row', { name: new RegExp(name) });
const shownRoles = () => {
  const roles: string[] = [];
  gridApi.forEachNodeAfterFilter((node) => roles.push(node.data.role));
  return roles;
};
const applyFilter = (colId: string, model: unknown) =>
  act(async () => {
    await gridApi.setColumnFilterModel(colId, model as null);
    gridApi.onFilterChanged();
  });
const contains = (filter: string) => ({ filterType: 'text', type: 'contains', filter });

beforeEach(() => vi.clearAllMocks());

describe('AccessTab — cells', () => {
  test('puts the columns in order', async () => {
    renderTab();
    await rowOf('team-x');

    expect(
      gridApi
        .getColumns()
        ?.map((column) => column.getColDef().headerName)
        .filter((name) => name?.trim()),
    ).toEqual([Key.ColRole, Key.ColGet, Key.ColModify, Key.ColRead, Key.ColWrite, Key.ColColumns, Key.ColRows]);
  });

  test('states Get as included in Modify and not through Read', async () => {
    renderTab();

    const editors = within(await rowOf('editors'));
    expect(editors.getByRole('img', { name: Key.MarkIncluded })).toBeInTheDocument();
    expect(editors.getAllByRole('img', { name: Key.MarkGranted })).toHaveLength(1);
    expect(within(await rowOf('team-x')).getAllByRole('img', { name: Key.MarkNone })).toHaveLength(3);
  });

  test('states what a reader reads and keeps the full condition reachable', async () => {
    renderTab();

    const all = within(await rowOf('analysts'));
    expect(all.getByText(Key.AllColumns)).toBeInTheDocument();
    expect(all.getByText(Key.AllRows)).toBeInTheDocument();
    const several = within(await rowOf('team-y'));
    expect(several.getByText(Key.NonSensitiveColumns)).toBeInTheDocument();
    expect(several.getByRole('button', { name: /ConditionsCount.*'EU'.* or .*'US'/ })).toBeInTheDocument();
  });

  test('marks the limits of a role without Read as kept', async () => {
    renderTab();

    const bot = within(await rowOf('ingest-bot'));
    expect(bot.getAllByRole('button', { name: new RegExp(Key.LimitKept) })).toHaveLength(2);
    expect(within(await rowOf('editors')).queryByText(new RegExp(Key.LimitKept))).toBeNull();
  });

  test('shows Set on source and links the source of an enrichment', async () => {
    renderTab(makeAccess(), 'orders');

    expect(within(await rowOf('team-x')).getAllByText(Key.SetOnSource)).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'orders' })).toHaveAttribute('href', tableDetailHref('orders'));
  });
});

describe('AccessTab — filters', () => {
  test.each<[string, string, unknown, string[]]>([
    ['the role name', 'role', contains('TEAM'), ['team-x', 'team-y']],
    ['a sensitive column', 'columns', contains('user_email'), ['analysts']],
    ['a row condition', 'rows', contains("'EU'"), ['ingest-bot', 'team-y']],
  ])('narrows the rows by %s', async (_name, colId, model, expected) => {
    renderTab();
    await rowOf('team-x');
    await applyFilter(colId, model);

    await waitFor(() => expect(shownRoles()).toEqual(expected));
  });

  test.each<[string, TableGrantKey, string, string[]]>([
    ['a held Get, Modify included', Get, QueryChipsI18nKey.ValueTrue, ['editors', 'team-y']],
    ['a missing Read', Read, QueryChipsI18nKey.ValueFalse, ['editors', 'ingest-bot']],
  ])('narrows the rows by %s', async (_name, colId, option, expected) => {
    const user = userEvent.setup();
    renderTab();
    await rowOf('team-x');
    const offsetParent = vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body);
    onTestFinished(() => offsetParent.mockRestore());
    act(() => gridApi.showColumnFilter(colId));
    await user.click(await screen.findByRole('checkbox', { name: option }));

    await waitFor(() => expect(shownRoles()).toEqual(expected));
  });

  test('narrows the rows from the search box of a column', async () => {
    const user = userEvent.setup();
    renderTab();
    await rowOf('team-x');
    await user.type(screen.getAllByPlaceholderText(BasicI18nKey.Search)[0], 'ingest');

    await waitFor(() => expect(shownRoles()).toEqual(['ingest-bot']));
  });

  test('says that no role matches', async () => {
    renderTab();
    await rowOf('team-x');
    await applyFilter('role', contains('nobody'));

    expect(await screen.findByText(Key.NoMatches)).toBeInTheDocument();
  });
});

describe('AccessTab — opening and removing', () => {
  test('opens a new role from Add role', async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(screen.getByRole('button', { name: Key.AddRole }));

    expect(screen.getByText('panel: new')).toBeInTheDocument();
  });

  test('opens the clicked row, selects it, and returns focus to it on close', async () => {
    const user = userEvent.setup();
    renderTab();
    await user.click(within(await rowOf('team-x')).getByText('team-x'));

    expect(screen.getByText('panel: team-x')).toBeInTheDocument();
    expect(await rowOf('team-x')).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('button', { name: 'close-panel' }));

    expect(await rowOf('team-x')).toHaveAttribute('aria-selected', 'false');
    expect(await rowOf('team-x')).toContainElement(document.activeElement as HTMLElement);
  });

  test('opens the focused row with Enter', async () => {
    const user = userEvent.setup();
    renderTab();
    const row = await rowOf('team-y');
    act(() => row.focus());
    await user.keyboard('{Enter}');

    expect(screen.getByText('panel: team-y')).toBeInTheDocument();
  });

  test('removes a role from its trash button without opening it, and closes the panel open on it', async () => {
    const user = userEvent.setup();
    const access = makeAccess({ 'team-x': ROLES['team-x'] });
    renderTab(access);
    await user.click(within(await rowOf('team-x')).getByText('team-x'));
    await user.click(screen.getByRole('button', { name: ActionMenuOperationI18nKey.Delete }));
    await user.click(await screen.findByRole('button', { name: Key.RemoveRole }));

    expect(access.removeRole).toHaveBeenCalledExactlyOnceWith('team-x');
    await waitFor(() => expect(screen.getByText('panel: closed')).toBeInTheDocument());
  });

  test('shows an empty state with Add role for a table with no roles', () => {
    renderTab(makeAccess({}));

    expect(screen.getByText(Key.EmptyTitle)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: Key.AddRole })).toBeEnabled();
  });

  test('disables Add role when the read failed', () => {
    renderTab(makeAccess({}, [], { status: AccessStatus.Failed }));

    expect(screen.queryByText(Key.EmptyTitle)).toBeNull();
    expect(screen.getByRole('button', { name: Key.AddRole })).toBeDisabled();
  });
});

describe('AccessTab — warnings', () => {
  const warning = (role: string, message: string, reason: IneffectiveGrantReason): IneffectiveGrant => ({
    role,
    key: Read,
    reason,
    message,
  });

  test('lists the warnings of Everyone above the grid and the others on their row', async () => {
    renderTab(
      makeAccess({ '*': entry([Read]), 'team-x': entry([Read]) }, [
        warning('*', 'lifts limits', IneffectiveGrantReason.LiftsRowPolicies),
        warning('*', 'reads every row', IneffectiveGrantReason.EveryoneReadsAllRows),
        warning('team-x', 'already global', IneffectiveGrantReason.AlreadyGlobal),
      ]),
    );

    expect(screen.getByText('lifts limits')).toBeInTheDocument();
    expect(screen.getByText('reads every row')).toBeInTheDocument();
    expect(screen.queryByText('already global')).toBeNull();
    expect(within(await rowOf('team-x')).getByRole('img', { name: /already global/ })).toBeInTheDocument();
    expect(within(await rowOf(Key.EveryoneLabel)).queryByRole('img', { name: /RoleWarnings/ })).toBeNull();
  });
});
