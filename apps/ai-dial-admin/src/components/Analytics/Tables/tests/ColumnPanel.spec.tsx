import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import ColumnPanel from '@/src/components/Analytics/Tables/ColumnPanel';
import { ColumnPanelMode } from '@/src/components/Analytics/Tables/models';
import { AnalyticsTablesI18nKey, ButtonsI18nKey, ErrorI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';

vi.mock('@epam/ai-dial-ui-kit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-ui-kit')>();
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Select: ({ id, labelProps, options, value, disabled, onChange, error }: any) => (
      <>
        <label htmlFor={id}>{labelProps?.label}</label>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <select id={id} value={value} disabled={disabled} onChange={(e: any) => onChange(e.target.value)}>
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {options.map((o: any) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        {error && <span role="alert">{error}</span>}
      </>
    ),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Switch: ({ labelProps: { label } = {}, isOn, disabled, caption, onChange }: any) => (
      <label>
        <span>{label}</span>
        <input type="checkbox" role="switch" checked={!!isOn} disabled={!!disabled} onChange={() => onChange(!isOn)} />
        {caption && <span>{caption}</span>}
      </label>
    ),
  };
});

const COLUMN: AnalyticsTableColumn = {
  source_name: 'user_hash',
  name: 'user_hash',
  type: AnalyticsFieldType.String,
  tag: 'principal',
  description: 'Hash of the user.',
  nullable: true,
};

const ENUM_COLUMN: AnalyticsTableColumn = {
  source_name: 'model',
  name: 'model',
  type: AnalyticsFieldType.Enum,
  enum_values: ['gpt', 'claude'],
};

interface RenderOptions {
  mode?: ColumnPanelMode;
  column?: AnalyticsTableColumn;
  existingNames?: string[];
  isNameLocked?: boolean;
  keyedByEnrichment?: string;
  isSensitiveDisabled?: boolean;
  canDelete?: boolean;
}

const renderPanel = ({ existingNames = ['other'], ...options }: RenderOptions = {}) => {
  const handlers = { onAdd: vi.fn(), onApply: vi.fn(), onDelete: vi.fn(), onClose: vi.fn() };
  const user = userEvent.setup();
  render(
    <ColumnPanel
      mode={ColumnPanelMode.Details}
      existing={{ sourceNames: existingNames, names: existingNames }}
      {...options}
      {...handlers}
    />,
  );
  return { user, ...handlers };
};

const nameInput = () => screen.getByRole('textbox', { name: /ColumnName/ });
const addButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Add });
const applyButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Apply });

describe('ColumnPanel — add mode', () => {
  const renderAdd = (options: RenderOptions = {}) => renderPanel({ mode: ColumnPanelMode.Add, ...options });

  test('opens empty with String selected, Add disabled and no Delete', () => {
    renderAdd();

    expect(screen.getByRole('region', { name: AnalyticsTablesI18nKey.AddColumnTitle })).toBeInTheDocument();
    expect(nameInput()).toHaveValue('');
    expect(screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type })).toHaveValue(AnalyticsFieldType.String);
    expect(addButton()).toBeDisabled();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();
  });

  test('Add hands the typed column back', async () => {
    const { user, onAdd } = renderAdd();

    await user.type(nameInput(), 'turns');
    await user.type(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.Tag }), 'usage');
    await user.click(addButton());

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ source_name: 'turns', name: 'turns', type: AnalyticsFieldType.String, tag: 'usage' }),
    );
  });

  test('a name already taken blocks Add and says so', async () => {
    const { user, onAdd } = renderAdd({ existingNames: ['turns'] });

    await user.type(nameInput(), 'turns');

    expect(addButton()).toBeDisabled();
    expect(screen.getByText(ErrorI18nKey.KeyValueExists)).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });

  test('an Array column needs its element type before Add enables', async () => {
    const { user, onAdd } = renderAdd();

    await user.type(nameInput(), 'tags');
    await user.selectOptions(
      screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type }),
      AnalyticsFieldType.Array,
    );
    expect(addButton()).toBeDisabled();

    await user.selectOptions(
      screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.ElementType }),
      AnalyticsFieldType.String,
    );
    await user.click(addButton());

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ type: AnalyticsFieldType.Array, element_type: AnalyticsFieldType.String }),
    );
  });

  test('a type that cannot be nullable forces Nullable off and disabled', async () => {
    const { user } = renderAdd();
    const nullable = screen.getByRole('switch', { name: /Nullable/ });
    await user.click(nullable);
    expect(nullable).toBeChecked();

    await user.selectOptions(
      screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type }),
      AnalyticsFieldType.Array,
    );

    expect(nullable).not.toBeChecked();
    expect(nullable).toBeDisabled();
    expect(screen.getByText(AnalyticsTablesI18nKey.ColumnNullableLater)).toBeInTheDocument();
  });

  test('an Enum column starts with one empty value and enables Add once the values are valid', async () => {
    const { user, onAdd } = renderAdd();

    await user.type(nameInput(), 'model');
    await user.selectOptions(
      screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type }),
      AnalyticsFieldType.Enum,
    );

    const values = () => screen.getAllByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn });
    expect(values()).toHaveLength(1);
    expect(addButton()).toBeDisabled();

    await user.type(values()[0], 'gpt');
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.EnumValuesAdd }));
    await user.type(values()[1], 'claude');
    await user.click(addButton());

    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ type: AnalyticsFieldType.Enum, enum_values: ['gpt', 'claude'] }),
    );
  });

  test('retyping away from Enum drops the values and a later Enum starts with one empty value', async () => {
    const { user } = renderAdd();
    const type = () => screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type });

    await user.selectOptions(type(), AnalyticsFieldType.Enum);
    await user.type(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn }), 'gpt');
    await user.selectOptions(type(), AnalyticsFieldType.String);
    expect(screen.queryByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn })).toBeNull();

    await user.selectOptions(type(), AnalyticsFieldType.Enum);
    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn })).toHaveValue('');
  });

  test('Cancel closes without adding', async () => {
    const { user, onAdd, onClose } = renderAdd();

    await user.type(nameInput(), 'turns');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onAdd).not.toHaveBeenCalled();
  });
});

describe('ColumnPanel — details mode', () => {
  test('shows the column with Type and Nullable fixed', () => {
    renderPanel({ column: COLUMN });

    expect(screen.getByRole('region', { name: AnalyticsTablesI18nKey.ColumnDetailsTitle })).toBeInTheDocument();
    expect(nameInput()).toHaveValue('user_hash');
    expect(screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type })).toBeDisabled();
    const nullable = screen.getByRole('switch', { name: /Nullable/ });
    expect(nullable).toBeChecked();
    expect(nullable).toBeDisabled();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ColumnNullableLater)).toBeNull();
  });

  test('Apply stays disabled until a field changes', async () => {
    const { user } = renderPanel({ column: COLUMN });
    expect(applyButton()).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.Tag }), 'x');

    expect(applyButton()).toBeEnabled();
  });

  test('Apply hands back the edited values and nothing else', async () => {
    const { user, onApply } = renderPanel({ column: COLUMN });

    const displayName = screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.DisplayName });
    await user.type(displayName, 'User');
    await user.click(applyButton());

    expect(onApply).toHaveBeenCalledWith({
      name: 'user_hash',
      display_name: 'User',
      tag: 'principal',
      description: 'Hash of the user.',
      sensitive: false,
    });
  });

  test('a duplicate or invalid name blocks Apply', async () => {
    const { user, onApply } = renderPanel({ column: COLUMN, existingNames: ['other'] });

    await user.clear(nameInput());
    await user.type(nameInput(), 'other');

    expect(screen.getByText(ErrorI18nKey.KeyValueExists)).toBeInTheDocument();
    expect(applyButton()).toBeDisabled();
    expect(onApply).not.toHaveBeenCalled();
  });

  test('a locked name is disabled, names the enrichment and leaves the rest editable', () => {
    renderPanel({ column: COLUMN, isNameLocked: true, keyedByEnrichment: 'enriched' });

    expect(nameInput()).toBeDisabled();
    expect(screen.getByText(AnalyticsTablesI18nKey.ColumnKeysEnrichment)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.DisplayName })).toBeEnabled();
  });

  test('Sensitive is disabled for a scan-metadata column and says why', () => {
    renderPanel({ column: COLUMN, isSensitiveDisabled: true });

    expect(screen.getByRole('switch', { name: /Sensitive/ })).toBeDisabled();
    expect(screen.getByText(AnalyticsTablesI18nKey.ScanColumnNotSensitive)).toBeInTheDocument();
  });

  test('Sensitive can be turned off for a stored sensitive column', async () => {
    const { user, onApply } = renderPanel({ column: { ...COLUMN, sensitive: true } });

    const sensitive = screen.getByRole('switch', { name: /Sensitive/ });
    expect(sensitive).toBeEnabled();
    await user.click(sensitive);
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Apply }));

    expect(onApply).toHaveBeenCalledWith(expect.objectContaining({ sensitive: false }));
  });

  test('an enum column lists its values read-only with the immutability note', () => {
    renderPanel({ column: ENUM_COLUMN });

    expect(screen.getByRole('list', { name: AnalyticsTablesI18nKey.EnumValues })).toBeInTheDocument();
    expect(screen.getByText('gpt')).toBeInTheDocument();
    expect(screen.getByText('claude')).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.EnumValuesImmutable)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn })).toBeNull();
  });

  test('Delete is offered for a droppable column and calls back', async () => {
    const { user, onDelete } = renderPanel({ column: COLUMN, canDelete: true });

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Delete }));

    expect(onDelete).toHaveBeenCalledOnce();
  });

  test('no Delete is offered for a column that cannot be dropped', () => {
    renderPanel({ column: COLUMN, canDelete: false });

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();
  });

  test('Cancel closes without applying', async () => {
    const { user, onApply, onClose } = renderPanel({ column: COLUMN });

    await user.type(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.Tag }), 'x');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onApply).not.toHaveBeenCalled();
  });
});
