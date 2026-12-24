import { notificationMock } from '@/test-mocks/notification';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps, useState } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { AccessChangeOutcome, AccessStatus } from '@/src/components/Analytics/Tables/access/models';
import RolePanel from '@/src/components/Analytics/Tables/access/RolePanel';
import { TableAccessState } from '@/src/components/Analytics/Tables/access/use-table-access';
import { buildRoleRows } from '@/src/components/Analytics/Tables/access/utils';
import { AnalyticsTableAccessI18nKey as Key, AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { QueryExprType, QueryFilterNode, QueryOperator, QueryValueType } from '@/src/models/analytics/query';
import {
  AnalyticsTableColumn,
  AnalyticsTableType,
  ColumnSelector,
  IneffectiveGrant,
  IneffectiveGrantReason,
  TableAccessEntry,
  TableGrantKey,
} from '@/src/models/analytics/table';
import { ConfigEntityOrigin } from '@/src/types/config-file-entity';

const { showNotification } = notificationMock;

vi.mock('@/src/components/Analytics/Tables/access/use-role-catalog', () => ({
  useRoleCatalog: () => ({
    roles: [
      { name: 'analysts', origin: ConfigEntityOrigin.ConfigFile },
      { name: 'team-x', origin: ConfigEntityOrigin.ConfigFile },
    ],
    isLoading: false,
  }),
}));

const FILTER: QueryFilterNode = {
  op: QueryOperator.Eq,
  args: [
    { type: QueryExprType.Field, name: 'region' },
    { type: QueryExprType.Value, value_type: QueryValueType.String, value: 'EU' },
  ],
};

vi.mock('@/src/components/Analytics/Tables/access/RowAccessEditor', () => ({
  default: ({
    filter,
    highlightedField,
    onChange,
  }: {
    filter: unknown;
    highlightedField: string | null;
    onChange: (filter: unknown) => void;
  }) => (
    <div>
      <span>{`filter: ${JSON.stringify(filter)}`}</span>
      <span>{`highlighted: ${highlightedField}`}</span>
      <button onClick={() => onChange(FILTER)}>set-limit</button>
      <button onClick={() => onChange(null)}>clear-limit</button>
    </div>
  ),
}));

const { Get, Read, Write, Modify } = TableGrantKey;
const ALL = { selector: ColumnSelector.All };
const NON_SENSITIVE = { selector: ColumnSelector.NonSensitive };

const COLUMNS: AnalyticsTableColumn[] = [
  { source_name: 'r', name: 'region', type: AnalyticsFieldType.String, tag: 'dimension' },
  { source_name: 'e', name: 'user_email', type: AnalyticsFieldType.String, sensitive: true },
];

const ENRICHMENTS = [
  {
    name: 'owners',
    type: AnalyticsTableType.Enrichment,
    columns: [{ source_name: 'o', name: 'owner', type: AnalyticsFieldType.String }],
  },
];

const entry = (privileges: TableGrantKey[], over: Partial<TableAccessEntry> = {}): TableAccessEntry => ({
  privileges,
  rows: null,
  columns: null,
  ...over,
});

const READER = entry([Read], { columns: NON_SENSITIVE });

const warning = (role: string, reason = IneffectiveGrantReason.AlreadyGlobal, key = Read): IneffectiveGrant => ({
  role,
  key,
  reason,
  message: `about ${reason}`,
});

const makeAccess = (roles: Record<string, TableAccessEntry>) =>
  ({
    status: AccessStatus.Ready,
    rows: buildRoleRows(roles, []),
    roles,
    warnings: [],
    isTabOffered: true,
    reload: vi.fn<TableAccessState['reload']>(),
    saveEntry: vi.fn<TableAccessState['saveEntry']>().mockResolvedValue({ outcome: AccessChangeOutcome.Done }),
    removeRole: vi.fn<TableAccessState['removeRole']>(),
  }) satisfies TableAccessState;

type PanelProps = ComponentProps<typeof RolePanel>;

const Host = (props: PanelProps) => {
  const [role, setRole] = useState(props.role);

  return <RolePanel {...props} role={role} onStored={setRole} />;
};

const renderPanel = (
  role: string | null,
  roles: Record<string, TableAccessEntry> = { 'team-x': READER },
  props: Partial<PanelProps> = {},
) => {
  const access = makeAccess(roles);
  const onClose = vi.fn();
  const onDelete = vi.fn();
  const panelProps: PanelProps = {
    tableName: 'events',
    columns: COLUMNS,
    isSystem: false,
    isEnrichment: false,
    enrichments: [],
    hasEnrichmentsFailed: false,
    access,
    role,
    onStored: vi.fn(),
    onDelete,
    onClose,
    ...props,
  };
  const { rerender } = render(<Host {...panelProps} />);

  return {
    access,
    onClose,
    onDelete,
    changeStored: (next: Record<string, TableAccessEntry>) =>
      rerender(<Host {...panelProps} access={{ ...access, roles: next }} />),
  };
};

const radio = (name: Key) => screen.getByRole('radio', { name: new RegExp(`^${name}`) });
const checkbox = (name: Key) => screen.getByRole('checkbox', { name: new RegExp(`^${name}`) });
const button = (name: string) => screen.getByRole('button', { name });
const rolePicker = () => screen.getByRole('combobox', { name: new RegExp(Key.ColRole) });

const pickRole = async (user: ReturnType<typeof userEvent.setup>, name: RegExp) => {
  await user.click(rolePicker());
  await user.click(await screen.findByRole('option', { name }));
};

beforeEach(() => vi.clearAllMocks());

describe('RolePanel — a new role', () => {
  test('shows nothing below the role until one is chosen', async () => {
    const user = userEvent.setup();
    renderPanel(null);

    expect(screen.getByRole('region', { name: Key.AddRole })).toBeInTheDocument();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(button(ButtonsI18nKey.Add)).toBeDisabled();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();

    await pickRole(user, /analysts/);

    expect(radio(Key.PermissionNone)).toBeChecked();
    expect(button(ButtonsI18nKey.Add)).toBeDisabled();
  });

  test('offers Everyone first and leaves out the roles that have an entry', async () => {
    const user = userEvent.setup();
    renderPanel(null);
    await user.click(rolePicker());

    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      expect.stringContaining(Key.EveryoneLabel),
      expect.stringContaining('analysts'),
    ]);
  });

  test('sends Read without Get, with non-sensitive columns, in one request and closes', async () => {
    const user = userEvent.setup();
    const { access, onClose } = renderPanel(null);
    await pickRole(user, /analysts/);
    await user.click(checkbox(Key.ColRead));
    expect(radio(Key.NonSensitiveColumns)).toBeChecked();
    await user.click(button(ButtonsI18nKey.Add));

    expect(access.saveEntry).toHaveBeenCalledExactlyOnceWith('analysts', READER);
    expect(showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ title: AnalyticsTablesI18nKey.AccessSaved }),
    );
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  test('stays open as details when the grant changed nothing, with Apply off until a change', async () => {
    const user = userEvent.setup();
    const { access, onClose, changeStored } = renderPanel(null);
    const grants = [warning('analysts'), warning('analysts', IneffectiveGrantReason.LiftsRowPolicies)];
    access.saveEntry.mockResolvedValue({
      outcome: AccessChangeOutcome.Done,
      result: { ...READER, role: 'analysts', generation: 2, ineffective_grants: grants },
      stored: READER,
    });
    await pickRole(user, /analysts/);
    await user.click(checkbox(Key.ColRead));
    await user.click(button(ButtonsI18nKey.Add));

    expect(await screen.findByRole('region', { name: Key.RoleDetails })).toBeInTheDocument();
    grants.forEach((grant) => expect(screen.getByText(grant.message)).toBeInTheDocument());
    expect(onClose).not.toHaveBeenCalled();
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();

    changeStored({ 'team-x': READER, analysts: READER });
    await user.click(checkbox(Key.ColWrite));
    expect(button(ButtonsI18nKey.Apply)).toBeEnabled();
  });
});

describe('RolePanel — a stored role', () => {
  test('is filled from the entry, takes focus and waits for a change', async () => {
    const user = userEvent.setup();
    renderPanel('team-x', { 'team-x': entry([Get, Modify]) });

    expect(screen.getByRole('region', { name: Key.RoleDetails })).toContainElement(
      document.activeElement as HTMLElement,
    );
    expect(screen.getByText('team-x')).toBeInTheDocument();
    expect(radio(Key.ColModify)).toBeChecked();
    expect(screen.queryByRole('radiogroup', { name: Key.ColumnAccess })).toBeNull();
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();

    await user.click(radio(Key.PermissionNone));
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();
    await user.click(checkbox(Key.ColWrite));
    expect(button(ButtonsI18nKey.Apply)).toBeEnabled();
  });

  test('keeps the stored limits when Read is turned off', async () => {
    const user = userEvent.setup();
    const stored = entry([Read, Write], { rows: { filter: FILTER }, columns: ['region'] });
    const { access } = renderPanel('team-x', { 'team-x': stored });
    await user.click(checkbox(Key.ColRead));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(access.saveEntry).toHaveBeenCalledWith('team-x', { ...stored, privileges: [Write] });
  });

  test('stores All columns as a selector, with the notice about new columns', async () => {
    const user = userEvent.setup();
    const { access } = renderPanel('team-x');
    expect(screen.getByText(Key.DerivedTablesNote)).toBeInTheDocument();
    await user.click(radio(Key.AllColumns));
    expect(screen.getByText(Key.AllColumnsNotice)).toBeInTheDocument();
    expect(screen.queryByText(Key.DerivedTablesNote)).toBeNull();
    await user.click(button(ButtonsI18nKey.Apply));

    expect(access.saveEntry).toHaveBeenCalledWith('team-x', entry([Read], { columns: ALL }));
  });

  test('blocks Specific rows until there is a limit and drops the limit for All rows', async () => {
    const user = userEvent.setup();
    const { access } = renderPanel('team-x');
    await user.click(radio(Key.SpecificRows));
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();
    await user.click(button('set-limit'));
    expect(button(ButtonsI18nKey.Apply)).toBeEnabled();
    await user.click(button('clear-limit'));
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();
    await user.click(button('set-limit'));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(access.saveEntry).toHaveBeenCalledWith('team-x', { ...READER, rows: { filter: FILTER } });
  });

  test('keeps the input and highlights the refused field when the save fails', async () => {
    const user = userEvent.setup();
    const { access, onClose } = renderPanel('team-x');
    access.saveEntry.mockResolvedValue({ outcome: AccessChangeOutcome.Failed, errorMessage: 'region is not stored' });
    await user.click(radio(Key.SpecificRows));
    await user.click(button('set-limit'));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(await screen.findByText('highlighted: region')).toBeInTheDocument();
    expect(button(ButtonsI18nKey.Apply)).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('offers Delete and Cancel', async () => {
    const user = userEvent.setup();
    const { onDelete, onClose } = renderPanel('team-x');
    await user.click(button(ButtonsI18nKey.Delete));
    await user.click(button(ButtonsI18nKey.Cancel));

    expect(onDelete).toHaveBeenCalledExactlyOnceWith('team-x');
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('RolePanel — specific columns', () => {
  const columnsPicker = () => screen.getByRole('combobox', { name: Key.SpecificColumns });

  test('needs a column, and stores the chosen names, a sensitive and an enrichment one included', async () => {
    const user = userEvent.setup();
    const { access } = renderPanel('team-x', undefined, { enrichments: ENRICHMENTS });
    await user.click(radio(Key.SpecificColumns));
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();

    await user.click(columnsPicker());
    const list = await screen.findByRole('dialog', { name: Key.SpecificColumns });
    await user.click(within(list).getByRole('checkbox', { name: /user_email/ }));
    await user.click(within(list).getByRole('checkbox', { name: /owners\.owner/ }));
    await user.keyboard('{Escape}');
    await user.click(button(ButtonsI18nKey.Apply));

    expect(access.saveEntry).toHaveBeenCalledWith('team-x', entry([Read], { columns: ['user_email', 'owners.owner'] }));
  });

  test('keeps a stored name the list does not know', async () => {
    const user = userEvent.setup();
    const { access } = renderPanel('team-x', { 'team-x': entry([Read], { columns: ['region', 'dropped'] }) });
    await user.click(checkbox(Key.ColWrite));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(access.saveEntry).toHaveBeenCalledWith('team-x', entry([Read, Write], { columns: ['region', 'dropped'] }));
  });

  test('says that enrichment columns could not be read', () => {
    renderPanel('team-x', { 'team-x': entry([Read], { columns: ['region'] }) }, { hasEnrichmentsFailed: true });

    expect(screen.getByText(Key.ColumnsEnrichmentsFailed)).toBeInTheDocument();
  });
});

describe('RolePanel — locks', () => {
  test('a system table locks Modify and Write with the reason', () => {
    renderPanel('team-x', undefined, { isSystem: true });

    expect(radio(Key.ColModify)).toBeDisabled();
    expect(checkbox(Key.ColWrite)).toBeDisabled();
    expect(checkbox(Key.ColRead)).toBeEnabled();
    expect(screen.getByText(Key.SystemLockReason)).toBeInTheDocument();
  });

  test('an enrichment offers only Modify and Write, without column and row access', () => {
    renderPanel('team-x', { 'team-x': entry([Write]) }, { isEnrichment: true });

    expect(radio(Key.ColGet)).toBeDisabled();
    expect(checkbox(Key.ColRead)).toBeDisabled();
    expect(radio(Key.ColModify)).toBeEnabled();
    expect(screen.queryByRole('radiogroup', { name: Key.RowAccess })).toBeNull();
  });
});

describe('RolePanel — Everyone', () => {
  const chooseEveryoneRead = async () => {
    const user = userEvent.setup();
    const view = renderPanel(null);
    await pickRole(user, new RegExp(Key.EveryoneLabel));
    await user.click(checkbox(Key.ColRead));

    return { user, ...view };
  };

  test('locks Modify and Write and warns before opening every row', async () => {
    const { user, access } = await chooseEveryoneRead();
    expect(radio(Key.ColModify)).toBeDisabled();
    expect(checkbox(Key.ColWrite)).toBeDisabled();
    expect(screen.getByText(Key.EveryoneAllRowsWarning)).toBeInTheDocument();

    await user.click(button(ButtonsI18nKey.Add));
    expect(access.saveEntry).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: Key.EveryoneConfirmGrant }));

    expect(access.saveEntry).toHaveBeenCalledExactlyOnceWith('*', READER);
  });

  test('leads to a row limit instead', async () => {
    const { user, access } = await chooseEveryoneRead();
    await user.click(button(ButtonsI18nKey.Add));
    await user.click(await screen.findByRole('button', { name: Key.EveryoneConfirmSetLimit }));

    expect(radio(Key.SpecificRows)).toBeChecked();
    expect(screen.queryByText(Key.EveryoneAllRowsWarning)).toBeNull();
    expect(access.saveEntry).not.toHaveBeenCalled();
  });

  test('does not ask again for an entry that is already open to everyone', async () => {
    const user = userEvent.setup();
    const { access } = renderPanel('*', { '*': READER });
    await user.click(radio(Key.ColGet));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(access.saveEntry).toHaveBeenCalledExactlyOnceWith('*', { ...READER, privileges: [Get, Read] });
  });
});

describe('RolePanel — a role changed by someone else', () => {
  test('stops at a conflict and shows what is stored after Reload role', async () => {
    const user = userEvent.setup();
    const { access } = renderPanel('team-x');
    access.saveEntry.mockResolvedValue({ outcome: AccessChangeOutcome.Conflict });
    access.reload.mockResolvedValue({ generation: 9, roles: { 'team-x': entry([Get]) }, ineffective_grants: [] });
    await user.click(checkbox(Key.ColWrite));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(await screen.findByText(Key.ConflictMessage)).toBeInTheDocument();
    expect(button(ButtonsI18nKey.Apply)).toBeDisabled();

    await user.click(button(Key.ReloadRole));

    await waitFor(() => expect(screen.queryByText(Key.ConflictMessage)).toBeNull());
    expect(radio(Key.ColGet)).toBeChecked();
    expect(checkbox(Key.ColWrite)).not.toBeChecked();
  });

  test('does not overwrite an entry that a reload of the tab showed to have changed', async () => {
    const user = userEvent.setup();
    const { access, changeStored } = renderPanel('team-x');
    changeStored({ 'team-x': entry([Get]) });
    await user.click(checkbox(Key.ColWrite));
    await user.click(button(ButtonsI18nKey.Apply));

    expect(screen.getByText(Key.ConflictMessage)).toBeInTheDocument();
    expect(access.saveEntry).not.toHaveBeenCalled();
  });
});
