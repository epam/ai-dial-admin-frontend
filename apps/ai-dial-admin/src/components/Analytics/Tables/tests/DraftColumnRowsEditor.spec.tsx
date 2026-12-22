import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, test, vi } from 'vitest';

import DraftColumnRowsEditor from '@/src/components/Analytics/Tables/DraftColumnRowsEditor';
import { createColumnRow } from '@/src/components/Analytics/Tables/utils';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { ColumnRow, ColumnRowError } from '@/src/models/analytics/tables-ui';

vi.mock('@epam/ai-dial-ui-kit', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-ui-kit')>();
  return {
    ...actual,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Select: ({ id, ariaLabel, options, value, onChange, error }: any) => (
      <>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <select id={id} aria-label={ariaLabel} value={value} onChange={(e: any) => onChange(e.target.value)}>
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
    Switch: ({ labelProps: { label } = {}, isOn, disabled, onChange }: any) => (
      <label>
        <span>{label}</span>
        <input type="checkbox" role="switch" checked={!!isOn} disabled={!!disabled} onChange={() => onChange(!isOn)} />
      </label>
    ),
  };
});

const row = (overrides?: Partial<ColumnRow>): ColumnRow => ({ ...createColumnRow(), ...overrides });

interface HarnessProps {
  initial: ColumnRow[];
  errors?: ColumnRowError[];
  onRows?: (rows: ColumnRow[]) => void;
}

const Harness = ({ initial, errors, onRows }: HarnessProps) => {
  const [rows, setRows] = useState(initial);
  return (
    <DraftColumnRowsEditor
      rows={rows}
      errors={errors}
      onChange={(next) => {
        setRows(next);
        onRows?.(next);
      }}
    />
  );
};

const renderEditor = (props: HarnessProps) => render(<Harness {...props} />);

const handles = () => screen.getAllByRole('button', { name: AnalyticsTablesI18nKey.ReorderColumn });
const nameInputs = () => screen.getAllByRole('textbox', { name: AnalyticsTablesI18nKey.ColumnName });

describe('DraftColumnRowsEditor — header', () => {
  test('marks the Type, Value and Nullable headers as read-only after publishing, and not Sensitive', () => {
    renderEditor({ initial: [row()] });

    expect(screen.getAllByRole('button', { name: AnalyticsTablesI18nKey.ReadOnlyAfterPublishing })).toHaveLength(3);
    const sensitiveHeader = screen.getAllByText(AnalyticsTablesI18nKey.Sensitive)[0].closest('div') as HTMLElement;
    expect(within(sensitiveHeader).queryByRole('button')).toBeNull();
  });

  test('shows the Value column header once, marked required', () => {
    renderEditor({ initial: [row(), row()] });

    expect(screen.getAllByText(AnalyticsTablesI18nKey.ValueColumn)).toHaveLength(1);
  });
});

describe('DraftColumnRowsEditor — Value cell', () => {
  test('reads "Not applicable" and is disabled for a type that takes no value', () => {
    renderEditor({ initial: [row()] });

    const cell = screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn });
    expect(cell).toBeDisabled();
    expect(cell).toHaveValue(AnalyticsTablesI18nKey.ValueNotApplicable);
  });

  test('offers the element-type selector for an Array row and patches the row', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({ initial: [row({ type: AnalyticsFieldType.Array })], onRows });

    await user.selectOptions(screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.ValueColumn }), 'string');

    expect(onRows).toHaveBeenCalledWith([expect.objectContaining({ element_type: 'string' })]);
  });

  test('reads as a call to set values for an Enum row with none', () => {
    renderEditor({ initial: [row({ type: AnalyticsFieldType.Enum })] });

    expect(screen.getByPlaceholderText(AnalyticsTablesI18nKey.SetValues)).toBeInTheDocument();
  });

  test('shows the one value, or the first value with a count of the rest', () => {
    renderEditor({
      initial: [
        row({ type: AnalyticsFieldType.Enum, enum_values: ['gpt-4o'] }),
        row({ type: AnalyticsFieldType.Enum, enum_values: ['gpt-4o', 'dall-e-3'] }),
      ],
    });

    const cells = screen.getAllByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn });
    expect(cells[0]).toHaveValue('gpt-4o');
    expect(cells[1]).toHaveValue(AnalyticsTablesI18nKey.EnumValuesSummary);
  });

  test('shows the cell error beside the Enum row', () => {
    renderEditor({
      initial: [row({ type: AnalyticsFieldType.Enum })],
      errors: [{ enum_values: AnalyticsTablesI18nKey.EnumValuesRequired }],
    });

    expect(screen.getByText(AnalyticsTablesI18nKey.EnumValuesRequired)).toBeInTheDocument();
  });

  test('retyping an Enum row to a type without a value drops its values and reads Not applicable', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({ initial: [row({ type: AnalyticsFieldType.Enum, enum_values: ['a', 'b'] })], onRows });

    await user.selectOptions(screen.getByRole('combobox', { name: AnalyticsTablesI18nKey.Type }), 'string');

    expect(onRows).toHaveBeenCalledWith([expect.objectContaining({ type: 'string', enum_values: [] })]);
    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn })).toHaveValue(
      AnalyticsTablesI18nKey.ValueNotApplicable,
    );
  });
});

describe('DraftColumnRowsEditor — values panel', () => {
  const dialog = () => screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.EnumValuesPanelTitle });
  const panel = () => within(dialog());
  // The drawer moves focus to itself in an animation frame after it opens; typing before that is a race.
  const openPanel = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.EnumValuesOpen }));
    await waitFor(() => expect(dialog()).toHaveFocus());
  };

  test('opens from the Value cell and writes the list to the row only on Apply', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({ initial: [row({ type: AnalyticsFieldType.Enum })], onRows });

    await openPanel(user);
    await user.type(panel().getByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn }), 'low');
    expect(onRows).not.toHaveBeenCalled();
    await user.click(panel().getByRole('button', { name: ButtonsI18nKey.Apply }));

    expect(onRows).toHaveBeenCalledWith([expect.objectContaining({ enum_values: ['low'] })]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('Cancel leaves the row as it was', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({ initial: [row({ type: AnalyticsFieldType.Enum, enum_values: ['low'] })], onRows });

    await openPanel(user);
    await user.type(panel().getByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn }), 'er');
    await user.click(panel().getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onRows).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('DraftColumnRowsEditor — rows', () => {
  test('the only row cannot be removed, and adding a second enables both', async () => {
    const user = userEvent.setup();
    renderEditor({ initial: [row()] });
    const removeButtons = () => screen.getAllByRole('button', { name: ButtonsI18nKey.Delete });

    expect(removeButtons()[0]).toBeDisabled();

    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.AddColumn }));

    expect(removeButtons()).toHaveLength(2);
    removeButtons().forEach((button) => expect(button).toBeEnabled());
  });

  test('removing a row drops it from the list', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({ initial: [row({ name: 'a', source_name: 'a' }), row({ name: 'b', source_name: 'b' })], onRows });

    await user.click(screen.getAllByRole('button', { name: ButtonsI18nKey.Delete })[0]);

    expect(onRows).toHaveBeenCalledWith([expect.objectContaining({ name: 'b' })]);
  });

  test('typing a name fills both the source name and the name', () => {
    const onRows = vi.fn();
    renderEditor({ initial: [row()], onRows });

    fireEvent.change(nameInputs()[0], { target: { value: 'event_id' } });

    expect(onRows).toHaveBeenCalledWith([expect.objectContaining({ source_name: 'event_id', name: 'event_id' })]);
  });

  test('Alt with the arrow keys on a handle moves the row, announces it and keeps focus on the handle', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({
      initial: [
        row({ name: 'a', source_name: 'a' }),
        row({ name: 'b', source_name: 'b' }),
        row({ name: 'c', source_name: 'c' }),
      ],
      onRows,
    });

    handles()[0].focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    expect(onRows).toHaveBeenLastCalledWith([
      expect.objectContaining({ name: 'b' }),
      expect.objectContaining({ name: 'a' }),
      expect.objectContaining({ name: 'c' }),
    ]);
    expect(handles()[1]).toHaveFocus();
    expect(screen.getByText(AnalyticsTablesI18nKey.ColumnMoved)).toBeInTheDocument();
  });

  test('a move past either end does nothing', async () => {
    const onRows = vi.fn();
    const user = userEvent.setup();
    renderEditor({ initial: [row({ name: 'a' }), row({ name: 'b' })], onRows });

    handles()[0].focus();
    await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
    handles()[1].focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');

    expect(onRows).not.toHaveBeenCalled();
  });
});
