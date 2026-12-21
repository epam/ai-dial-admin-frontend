import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createTable } from '@/src/app/[lang]/tables/actions';
import CreateTablePopup from '@/src/components/Analytics/Tables/CreateTablePopup';
import { AnalyticsTablesI18nKey, ButtonsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { AnalyticsTable, AnalyticsTableType, TableWriteMode } from '@/src/models/analytics/table';

vi.mock('@/src/app/[lang]/tables/actions');
const tables: AnalyticsTable[] = [
  { name: 'events', type: AnalyticsTableType.Source },
  { name: 'rollups', type: AnalyticsTableType.Enrichment, source_table: 'events' },
];

const onClose = vi.fn();

const setup = () => render(<CreateTablePopup tables={tables} onClose={onClose} onCreated={vi.fn()} />);

const nameField = () => screen.getByLabelText(AnalyticsTablesI18nKey.Name, { exact: false });
// Input remounts on re-render, so per-keystroke typing detaches; set the value in one change event.
const typeName = (value: string) => fireEvent.change(nameField(), { target: { value } });
const descriptionField = () => screen.getByLabelText(AnalyticsTablesI18nKey.Description);
const submitButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Create });
const radio = (key: AnalyticsTablesI18nKey) => screen.getByRole('radio', { name: key });
const chooseEnrichment = () => fireEvent.click(radio(AnalyticsTablesI18nKey.TypeEnrichment));
const sourceSelect = () => screen.getByRole('combobox', { name: new RegExp(AnalyticsTablesI18nKey.SourceTable) });

beforeEach(() => {
  vi.clearAllMocks();
});

describe('CreateTablePopup', () => {
  test('is one popup titled for a table, with Source chosen and the type offered inside it', () => {
    setup();

    expect(screen.getByText(AnalyticsTablesI18nKey.CreateTableTitle)).toBeInTheDocument();
    expect(radio(AnalyticsTablesI18nKey.TypeSource)).toBeChecked();
    expect(radio(AnalyticsTablesI18nKey.TypeEnrichment)).not.toBeChecked();
  });

  test('closes through Cancel', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  test('keeps the name and description typed before the type is switched', () => {
    setup();
    typeName('orders');
    fireEvent.change(descriptionField(), { target: { value: 'One row per order' } });

    chooseEnrichment();

    expect(nameField()).toHaveValue('orders');
    expect(descriptionField()).toHaveValue('One row per order');
  });
});

describe('CreateTablePopup source', () => {
  test('renders only identity fields — no columns/ordering key/partition sections', () => {
    setup();
    expect(nameField()).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.Columns)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.OrderingKey)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.PartitionColumn)).not.toBeInTheDocument();
  });

  test('submit is disabled while the name is blank', () => {
    setup();
    expect(submitButton()).toBeDisabled();
  });

  test('an invalid name shows the format error and keeps submit disabled', () => {
    setup();
    typeName('Bad Name');
    expect(screen.getByText(ErrorI18nKey.SnakeCaseIdentifier)).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });

  test('a name that collides with an existing table shows the exists error', () => {
    setup();
    typeName('events');
    expect(screen.getByText(ErrorI18nKey.KeyValueExists)).toBeInTheDocument();
  });

  test('a valid, unique name enables submit and sends an identity-only payload', () => {
    vi.mocked(createTable).mockResolvedValue({ success: true });
    setup();
    typeName('orders');
    expect(screen.queryByText(ErrorI18nKey.SnakeCaseIdentifier)).not.toBeInTheDocument();
    expect(submitButton()).not.toBeDisabled();

    fireEvent.click(submitButton());

    expect(createTable).toHaveBeenCalledWith({
      name: 'orders',
      type: AnalyticsTableType.Source,
      write: TableWriteMode.Append,
    });
  });

  test('sends the description when one is typed', () => {
    vi.mocked(createTable).mockResolvedValue({ success: true });
    setup();
    typeName('orders');
    fireEvent.change(descriptionField(), { target: { value: ' One row per order ' } });

    fireEvent.click(submitButton());

    expect(createTable).toHaveBeenCalledWith({
      name: 'orders',
      type: AnalyticsTableType.Source,
      description: 'One row per order',
      write: TableWriteMode.Append,
    });
  });

  test('offers exactly the two write disciplines beside the two table types, seeded to append', () => {
    setup();

    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(radio(AnalyticsTablesI18nKey.WriteModeAppend)).toBeChecked();
    expect(radio(AnalyticsTablesI18nKey.WriteModeUpsertByKey)).not.toBeChecked();
  });

  test('states what each discipline does to a write against a key the table already holds', () => {
    setup();

    expect(screen.getByText(AnalyticsTablesI18nKey.WriteModeAppendDescription)).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.WriteModeUpsertByKeyDescription)).toBeInTheDocument();
  });

  test('explains that the write discipline is fixed through an information control on its label', () => {
    setup();

    expect(screen.getByRole('button', { name: AnalyticsTablesI18nKey.WriteModeHint })).toBeInTheDocument();
  });

  test('selecting the collapsing discipline sends it in the payload', () => {
    vi.mocked(createTable).mockResolvedValue({ success: true });
    setup();
    typeName('orders');
    fireEvent.click(radio(AnalyticsTablesI18nKey.WriteModeUpsertByKey));

    fireEvent.click(submitButton());

    expect(createTable).toHaveBeenCalledWith({
      name: 'orders',
      type: AnalyticsTableType.Source,
      write: TableWriteMode.UpsertByKey,
    });
  });
});

describe('CreateTablePopup enrichment', () => {
  test('shows a required source-table select instead of the write discipline', () => {
    setup();

    chooseEnrichment();

    expect(sourceSelect()).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.WriteMode)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.Columns)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.GrainKey)).not.toBeInTheDocument();
  });

  test('starts with no source table chosen, and offers only source tables', async () => {
    const user = userEvent.setup();
    setup();
    chooseEnrichment();

    expect(sourceSelect()).toHaveAttribute('placeholder', AnalyticsTablesI18nKey.SelectSourceTable);
    expect(sourceSelect()).toHaveValue('');

    await user.click(sourceSelect());

    expect(await screen.findByRole('option', { name: 'events' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'rollups' })).toBeNull();
  });

  test('keeps submit disabled until a source table is chosen', async () => {
    const user = userEvent.setup();
    setup();
    chooseEnrichment();
    typeName('user_flags');
    expect(submitButton()).toBeDisabled();

    await user.click(sourceSelect());
    await user.click(await screen.findByRole('option', { name: 'events' }));

    expect(submitButton()).not.toBeDisabled();
  });

  test('sends an identity-only enrichment payload with no write discipline', async () => {
    const user = userEvent.setup();
    vi.mocked(createTable).mockResolvedValue({ success: true });
    setup();
    chooseEnrichment();
    typeName('user_flags');
    await user.click(sourceSelect());
    await user.click(await screen.findByRole('option', { name: 'events' }));

    fireEvent.click(submitButton());

    expect(createTable).toHaveBeenCalledWith({
      name: 'user_flags',
      type: AnalyticsTableType.Enrichment,
      source_table: 'events',
    });
  });

  test('does not send the write discipline picked before switching to enrichment', async () => {
    const user = userEvent.setup();
    vi.mocked(createTable).mockResolvedValue({ success: true });
    setup();
    fireEvent.click(radio(AnalyticsTablesI18nKey.WriteModeUpsertByKey));
    chooseEnrichment();
    typeName('user_flags');
    await user.click(sourceSelect());
    await user.click(await screen.findByRole('option', { name: 'events' }));

    fireEvent.click(submitButton());

    expect(vi.mocked(createTable).mock.calls[0][0]).not.toHaveProperty('write');
  });
});
