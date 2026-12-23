import { appContextMock } from '@/test-mocks/app-context';
import { saveValidationMock } from '@/test-mocks/save-validation';
import { JSONEditorError } from '@/src/types/editor';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  defineTableSchema,
  getTable,
  getTables,
  saveTableSchemaDraft,
  updateTable,
} from '@/src/app/[lang]/tables/actions';
import TableDetailView from '@/src/components/Analytics/Tables/TableDetailView';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTable, AnalyticsTableType, TableStatus } from '@/src/models/analytics/table';

vi.mock('@/src/app/[lang]/tables/actions');
beforeEach(() => {
  appContextMock.use(() => ({ featureFlags: { analyticsEnabled: true } }));
});

const permissions = vi.hoisted(() => ({
  value: {
    canDelete: true,
    canWrite: true,
    canModify: true,
    canManageRoles: true,
    canChangeSensitive: true,
    isRowsRestricted: false,
  },
}));

// The Access tab is not what this file proves; its data hook is covered in use-table-access.spec.
vi.mock('@/src/components/Analytics/Tables/access/use-table-access', () => ({
  useTableAccess: () => ({ isTabOffered: false }),
}));

vi.mock('@/src/hooks/use-analytics-table-permissions', () => ({
  useAnalyticsTablePermissions: () => permissions.value,
}));

// Stands in for the live column surface on an ACTIVE table.
vi.mock('@/src/components/Grid/GridView/GridView', () => ({ default: () => <div>columns-grid</div> }));

// The column form's own behavior is covered in DraftSchemaEditor.spec.tsx; here it is a control that
// calls the same `draft.update` prop a real edit would, since an inert stand-in cannot drive a form
// edit — the shape both existing Tables specs mock it as.
vi.mock('@/src/components/Analytics/Tables/DraftSchemaEditor', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: ({ draft }: any) => (
    <>
      <button type="button" onClick={() => draft.update('orderingKey', ['event_id', 'request_time'])}>
        edit-column-form
      </button>
      <button
        type="button"
        onClick={() =>
          draft.update('columns', [
            { ...draft.form.columns[0], type: 'array', element_type: '' },
            ...draft.form.columns.slice(1),
          ])
        }
      >
        break-column-form
      </button>
    </>
  ),
}));

// Mocked one level up from JsonEditorBase, at the props boundary: this file proves the header's
// reaction to a document change, not the editor's own parse/seed mechanics (TableDraftJsonEditor.spec
// covers those over the real editor).
vi.mock('@/src/components/EntityTabs/JsonEditor/JsonEditor', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  default: (props: any) => (
    <div role="application" aria-label="JSON editor">
      <button type="button" onClick={() => props.setSelectedEntity({ ...props.entity, description: 'Edited.' })}>
        edit-json
      </button>
    </div>
  ),
}));

const sourceDraft = (overrides: Partial<AnalyticsTable> = {}): AnalyticsTable => ({
  name: 'dial_usage_log',
  type: AnalyticsTableType.Source,
  status: TableStatus.Pending,
  ordering_key: ['event_id'],
  columns: [
    { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid },
    { source_name: 'request_time', name: 'request_time', type: AnalyticsFieldType.Timestamp },
  ],
  ...overrides,
});

const renderView = (initialTable: AnalyticsTable = sourceDraft()) =>
  render(<TableDetailView name={initialTable.name} initialTable={initialTable} apiBaseUrl="" flightUri="" />);

const jsonToggle = () => screen.queryByRole('switch');
const toggle = () => screen.getByRole('switch');
const openEditor = (user: ReturnType<typeof userEvent.setup>) => user.click(toggle());
const editColumnForm = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'edit-column-form' }));
const editDocument = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'edit-json' }));

const publishButton = () => screen.queryByRole('button', { name: ButtonsI18nKey.Publish });
const saveDraftButton = () => screen.queryByRole('button', { name: AnalyticsTablesI18nKey.SaveAsDraft });
const discardButton = () => screen.queryByRole('button', { name: ButtonsI18nKey.Discard });
const deleteButton = () => screen.queryByRole('button', { name: AnalyticsTablesI18nKey.DeleteTable });

// Discard opens a confirmation whose confirm control carries the same label as the header button, so
// the prompt's own button is the last one on screen.
const confirmDiscard = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(discardButton() as HTMLElement);
  const buttons = screen.getAllByRole('button', { name: ButtonsI18nKey.Discard });
  await user.click(buttons[buttons.length - 1]);
};

// Publish opens a confirmation whose confirm control carries the same label as the header button, so it is
// addressed through the dialog.
const publishDialog = () => within(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.PublishConfirmTitle }));
const confirmPublish = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(publishButton() as HTMLElement);
  await user.click(publishDialog().getByRole('button', { name: ButtonsI18nKey.Publish }));
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getTables).mockResolvedValue({ success: true, response: [] });
  vi.mocked(getTable).mockResolvedValue({ success: false, status: 500 });
  vi.mocked(saveTableSchemaDraft).mockResolvedValue({ success: true });
  permissions.value = { ...permissions.value, canDelete: true, canWrite: true, canModify: true, canManageRoles: true };
});

describe('TableDetailView — the changed-entity header', () => {
  test("editing the JSON document swaps the header's actions", async () => {
    const user = userEvent.setup();
    renderView();
    await openEditor(user);

    await editDocument(user);

    expect(discardButton()).toBeInTheDocument();
    expect(saveDraftButton()).toBeInTheDocument();
    expect(publishButton()).not.toBeInTheDocument();
    expect(deleteButton()).not.toBeInTheDocument();
    expect(jsonToggle()).not.toBeInTheDocument();
  });

  test("editing the column form swaps the header's actions", async () => {
    const user = userEvent.setup();
    renderView();

    await editColumnForm(user);

    expect(discardButton()).toBeInTheDocument();
    expect(saveDraftButton()).toBeInTheDocument();
    expect(publishButton()).not.toBeInTheDocument();
    expect(deleteButton()).not.toBeInTheDocument();
    expect(jsonToggle()).not.toBeInTheDocument();
  });

  test('an untouched draft offers Delete table, Publish and the JSON toggle, in that order, and no Discard', () => {
    renderView();

    const del = deleteButton() as HTMLElement;
    const publish = publishButton() as HTMLElement;
    const toggleControl = jsonToggle() as HTMLElement;
    expect(del.compareDocumentPosition(publish) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(publish.compareDocumentPosition(toggleControl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(discardButton()).not.toBeInTheDocument();
  });

  test('an untouched draft with no columns offers a disabled Publish', () => {
    renderView(sourceDraft({ columns: [], ordering_key: [] }));

    expect(publishButton()).toBeDisabled();
    expect(discardButton()).not.toBeInTheDocument();
  });

  test('an untouched FAILED draft seeded from its stored definition can be published as it stands', async () => {
    vi.mocked(defineTableSchema).mockResolvedValue({ success: true });
    const user = userEvent.setup();
    renderView(sourceDraft({ status: TableStatus.Failed }));

    expect(publishButton()).toBeEnabled();
    expect(discardButton()).not.toBeInTheDocument();

    await confirmPublish(user);

    expect(defineTableSchema).toHaveBeenCalledWith('dial_usage_log', {
      columns: [
        { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid, nullable: false },
        { source_name: 'request_time', name: 'request_time', type: AnalyticsFieldType.Timestamp, nullable: false },
      ],
      ordering_key: ['event_id'],
    });
  });

  test('unresolved parse markers hold the changed header up even though the last parsed document is unchanged', async () => {
    saveValidationMock.set({ jsonErrors: [{ message: 'Expected comma', startLineNumber: 4 }] as JSONEditorError[] });
    const user = userEvent.setup();
    renderView();

    await openEditor(user);

    expect(discardButton()).toBeInTheDocument();
    expect(saveDraftButton()).toBeInTheDocument();
    expect(publishButton()).not.toBeInTheDocument();
    expect(deleteButton()).not.toBeInTheDocument();
    expect(jsonToggle()).not.toBeInTheDocument();
  });

  test('confirming Discard restores both surfaces and keeps the editor as the active surface', async () => {
    const user = userEvent.setup();
    renderView();
    await openEditor(user);
    await editDocument(user);
    expect(discardButton()).toBeInTheDocument();

    await confirmDiscard(user);

    expect(discardButton()).not.toBeInTheDocument();
    expect(publishButton()).toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
    expect(jsonToggle()).toBeInTheDocument();
    // Still the active surface: the JSON editor, not the column form.
    expect(screen.getByRole('application', { name: 'JSON editor' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'edit-column-form' })).not.toBeInTheDocument();
  });

  test('activating Discard requires confirmation, and dismissing it changes nothing', async () => {
    const user = userEvent.setup();
    renderView();
    await editColumnForm(user);
    expect(discardButton()).toBeInTheDocument();

    await user.click(discardButton() as HTMLElement);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.ContinueEditing }));

    expect(discardButton()).toBeInTheDocument();
    expect(saveDraftButton()).toBeInTheDocument();
    expect(deleteButton()).not.toBeInTheDocument();
  });

  test('the changed header is offered only to a caller who may modify', async () => {
    permissions.value = {
      ...permissions.value,
      canDelete: true,
      canWrite: false,
      canModify: false,
      canManageRoles: true,
    };
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('button', { name: 'edit-column-form' }));

    expect(publishButton()).not.toBeInTheDocument();
    expect(saveDraftButton()).not.toBeInTheDocument();
    expect(discardButton()).not.toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
  });

  // The toggle is only reachable from an unchanged draft, so opening it without writing must not mark
  // the draft changed, and a later save from the column form must carry that form's own body alone.
  // Guards against `isDocumentChanged` comparing by reference: that bug would mark the draft changed the
  // moment the editor opens, even with no edit made.
  test('opening the editor and leaving it does not change what the column form saves', async () => {
    const user = userEvent.setup();
    renderView();

    await openEditor(user);

    expect(jsonToggle()).toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
    expect(discardButton()).not.toBeInTheDocument();

    await openEditor(user);
    await editColumnForm(user);
    await user.click(saveDraftButton() as HTMLElement);

    expect(saveTableSchemaDraft).toHaveBeenCalledWith('dial_usage_log', {
      columns: [
        { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid, nullable: false },
        { source_name: 'request_time', name: 'request_time', type: AnalyticsFieldType.Timestamp, nullable: false },
      ],
      ordering_key: ['event_id', 'request_time'],
    });
    expect(updateTable).not.toHaveBeenCalled();
    expect(defineTableSchema).not.toHaveBeenCalled();
  });

  test('Save as draft from the column form sends the draft save alone and returns the header to unchanged', async () => {
    vi.mocked(getTable).mockResolvedValue({
      success: true,
      response: sourceDraft({ ordering_key: ['event_id', 'request_time'] }),
    });
    const user = userEvent.setup();
    renderView();
    await editColumnForm(user);

    await user.click(saveDraftButton() as HTMLElement);

    expect(saveTableSchemaDraft).toHaveBeenCalledOnce();
    expect(updateTable).not.toHaveBeenCalled();
    expect(defineTableSchema).not.toHaveBeenCalled();
    await waitFor(() => expect(saveDraftButton()).not.toBeInTheDocument());
    expect(discardButton()).not.toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
    expect(publishButton()).toBeInTheDocument();
    expect(jsonToggle()).toBeInTheDocument();
  });

  test('a saved draft is then published as it is stored', async () => {
    vi.mocked(getTable).mockResolvedValue({
      success: true,
      response: sourceDraft({ ordering_key: ['event_id', 'request_time'] }),
    });
    vi.mocked(defineTableSchema).mockResolvedValue({ success: true });
    const user = userEvent.setup();
    renderView();
    await editColumnForm(user);
    await user.click(saveDraftButton() as HTMLElement);
    await waitFor(() => expect(saveDraftButton()).not.toBeInTheDocument());

    await confirmPublish(user);

    expect(defineTableSchema).toHaveBeenCalledWith(
      'dial_usage_log',
      expect.objectContaining({ ordering_key: ['event_id', 'request_time'] }),
    );
  });

  test('a failed save keeps the changed header and the edits', async () => {
    vi.mocked(saveTableSchemaDraft).mockResolvedValue({ success: false, errorMessage: 'refused' });
    const user = userEvent.setup();
    renderView();
    await editColumnForm(user);

    await user.click(saveDraftButton() as HTMLElement);

    expect(saveDraftButton()).toBeEnabled();
    expect(discardButton()).toBeInTheDocument();
    expect(publishButton()).not.toBeInTheDocument();
  });

  test('Save as draft is disabled while the column form declares something the service would refuse', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('button', { name: 'break-column-form' }));

    expect(saveDraftButton()).toBeDisabled();
    expect(discardButton()).toBeEnabled();
  });

  test('Save as draft from the JSON editor is never disabled by the column form', async () => {
    const user = userEvent.setup();
    renderView(sourceDraft({ columns: [], ordering_key: [] }));
    await openEditor(user);

    await editDocument(user);

    expect(saveDraftButton()).toBeEnabled();
  });

  test('Publish asks for confirmation naming the table before it sends anything', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(publishButton() as HTMLElement);

    expect(publishDialog().getByText('dial_usage_log')).toBeInTheDocument();
    expect(defineTableSchema).not.toHaveBeenCalled();
    expect(updateTable).not.toHaveBeenCalled();
  });

  test('cancelling the confirmation sends nothing and leaves the draft as it was', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(publishButton() as HTMLElement);
    await user.click(publishDialog().getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog', { name: AnalyticsTablesI18nKey.PublishConfirmTitle })).not.toBeInTheDocument();
    expect(defineTableSchema).not.toHaveBeenCalled();
    expect(updateTable).not.toHaveBeenCalled();
    expect(deleteButton()).toBeInTheDocument();
    expect(publishButton()).toBeInTheDocument();
  });

  test('the JSON editor publishes through the same confirmation, the metadata request first', async () => {
    vi.mocked(updateTable).mockResolvedValue({ success: true });
    vi.mocked(defineTableSchema).mockResolvedValue({ success: true });
    const user = userEvent.setup();
    renderView();
    await openEditor(user);

    await user.click(publishButton() as HTMLElement);
    expect(updateTable).not.toHaveBeenCalled();
    await user.click(publishDialog().getByRole('button', { name: ButtonsI18nKey.Publish }));

    expect(updateTable).toHaveBeenCalled();
    expect(defineTableSchema).toHaveBeenCalled();
  });

  test("an ACTIVE table's header is untouched", () => {
    renderView(sourceDraft({ status: TableStatus.Active }));

    expect(discardButton()).not.toBeInTheDocument();
    expect(publishButton()).not.toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
    expect(deleteButton()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumns })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddRows })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.Connect })).toBeInTheDocument();
  });
});
