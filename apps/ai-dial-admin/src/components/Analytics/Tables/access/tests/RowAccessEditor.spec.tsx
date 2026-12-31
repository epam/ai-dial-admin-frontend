import { render, screen, within } from '@testing-library/react';
import userEvent, { UserEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import RowAccessEditor from '@/src/components/Analytics/Tables/access/RowAccessEditor';
import { AnalyticsTableAccessI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import {
  CallerValueName,
  QueryExprType,
  QueryFilterNode,
  QueryLogicalOperator,
  QueryOperator,
  QueryValueType,
} from '@/src/models/analytics/query';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';

const findMatches = vi.fn((_pattern: string) => [{ range: { startLineNumber: 1 } }]);
const createDecorationsCollection = vi.fn((_decorations: unknown[]) => ({ clear: vi.fn() }));

vi.mock('@/src/components/Common/JsonEditorBase/JsonEditorBase', () => ({
  default: ({
    value,
    onChange,
    onEditorMount,
  }: {
    value: string;
    onChange: (text: string) => void;
    onEditorMount: (editor: unknown) => void;
  }) => (
    <textarea
      aria-label="json"
      ref={(node) => {
        if (node) onEditorMount({ createDecorationsCollection, getModel: () => ({ findMatches }) });
      }}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  ),
}));

const COLUMNS: AnalyticsTableColumn[] = [
  { source_name: 'p', name: 'project_id', type: AnalyticsFieldType.String },
  { source_name: 'e', name: 'user_email', type: AnalyticsFieldType.String, sensitive: true },
  { source_name: 'c', name: 'cost', type: AnalyticsFieldType.Decimal },
];

const eq = (name: string, value: string): QueryFilterNode => ({
  op: QueryOperator.Eq,
  args: [
    { type: QueryExprType.Field, name },
    { type: QueryExprType.Value, value_type: QueryValueType.String, value },
  ],
});
const group = (op: QueryLogicalOperator, ...args: QueryFilterNode[]): QueryFilterNode => ({ op, args });
const NESTED = group(
  QueryLogicalOperator.And,
  eq('project_id', 'A'),
  group(QueryLogicalOperator.Or, eq('project_id', 'B'), eq('project_id', 'C')),
);

const onChange = vi.fn();

const Host = ({ initial, highlighted }: { initial: QueryFilterNode | null; highlighted: string | null }) => {
  const [filter, setFilter] = useState(initial);

  return (
    <RowAccessEditor
      tableName="events"
      columns={COLUMNS}
      filter={filter}
      highlightedField={highlighted}
      onChange={(next) => {
        onChange(next);
        setFilter(next);
      }}
    />
  );
};

const renderEditor = (initial: QueryFilterNode | null = null, highlighted: string | null = null) =>
  render(<Host initial={initial} highlighted={highlighted} />);

const view = (key: AnalyticsTableAccessI18nKey) => screen.getByRole('radio', { name: key });
const addButton = () => screen.getByRole('button', { name: AnalyticsTableAccessI18nKey.Condition });
const chip = (text: string) => screen.getByRole('button', { name: new RegExp(text) });
const applyButton = (dialog: HTMLElement) => within(dialog).getByRole('button', { name: ButtonsI18nKey.Apply });
const pick = async (user: UserEvent, dialog: HTMLElement, name: RegExp, option: string | RegExp) => {
  await user.click(within(dialog).getByRole('combobox', { name }));
  await user.click(await screen.findByRole('option', { name: option }));
};

const COLUMN = /QueryChips.Column/;
const OPERATOR = /QueryBuilder.Operator/;
const TYPE = /OperandType/;
const VALUE = /QueryChips.Value/;

beforeEach(() => vi.clearAllMocks());

describe('RowAccessEditor — builder', () => {
  test('adds a condition as a chip once it is complete', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(addButton());
    const dialog = await screen.findByRole('dialog');
    expect(applyButton(dialog)).toBeDisabled();

    await pick(user, dialog, COLUMN, /project_id/);
    expect(applyButton(dialog)).toBeDisabled();
    await user.type(within(dialog).getByRole('textbox', { name: VALUE }), 'EU');
    await user.click(applyButton(dialog));

    expect(chip("project_id .* 'EU'")).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(group(QueryLogicalOperator.And, eq('project_id', 'EU')));
  });

  test('offers the stored columns, the sensitive one included', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(addButton());
    await user.click(within(await screen.findByRole('dialog')).getByRole('combobox', { name: COLUMN }));

    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual([
      expect.stringContaining('project_id'),
      expect.stringContaining('user_email'),
      expect.stringContaining('cost'),
    ]);
  });

  test('changes and removes a condition from its chip', async () => {
    const user = userEvent.setup();
    renderEditor(eq('project_id', 'A'));
    await user.click(chip("'A'"));
    const dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByRole('textbox', { name: VALUE });
    await user.clear(input);
    await user.type(input, 'B');
    await user.click(applyButton(dialog));
    expect(chip("'B'")).toBeInTheDocument();

    await user.click(chip("'B'"));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: ButtonsI18nKey.Remove }));

    expect(screen.queryByRole('button', { name: /'B'/ })).toBeNull();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('joins two conditions by the chosen operator and explains NOT', async () => {
    const user = userEvent.setup();
    const both = [eq('project_id', 'A'), eq('project_id', 'B')];
    renderEditor(group(QueryLogicalOperator.And, ...both));

    await user.click(screen.getByRole('radio', { name: 'OR' }));
    expect(onChange).toHaveBeenLastCalledWith(group(QueryLogicalOperator.Or, ...both));
    expect(screen.queryByText(AnalyticsTableAccessI18nKey.NotHint)).toBeNull();

    await user.click(screen.getByRole('radio', { name: 'NOT' }));
    expect(onChange).toHaveBeenLastCalledWith(
      group(QueryLogicalOperator.Not, group(QueryLogicalOperator.And, ...both)),
    );
    expect(screen.getByText(AnalyticsTableAccessI18nKey.NotHint)).toBeInTheDocument();
  });

  test('offers no join for one condition, and keeps showing NOT over one', () => {
    const { unmount } = renderEditor(eq('project_id', 'A'));
    expect(screen.queryByRole('radio', { name: 'AND' })).toBeNull();
    unmount();

    renderEditor(group(QueryLogicalOperator.Not, eq('project_id', 'A')));
    expect(screen.getByRole('radio', { name: 'NOT' })).toBeChecked();
  });
});

describe('RowAccessEditor — caller value', () => {
  test('is saved as a parameter once one is picked', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(addButton());
    const dialog = await screen.findByRole('dialog');
    await pick(user, dialog, COLUMN, /project_id/);
    await pick(user, dialog, TYPE, /OperandCallerValue/);
    expect(applyButton(dialog)).toBeDisabled();
    await pick(user, dialog, VALUE, /CallerProject/);
    await user.click(applyButton(dialog));

    expect(chip(CallerValueName.Project)).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(
      group(QueryLogicalOperator.And, {
        op: QueryOperator.Eq,
        args: [
          { type: QueryExprType.Field, name: 'project_id' },
          { type: QueryExprType.Param, name: CallerValueName.Project },
        ],
      }),
    );
  });

  test('is offered neither for another type nor for another operator, which returns it to an empty value', async () => {
    const user = userEvent.setup();
    renderEditor({
      op: QueryOperator.Eq,
      args: [
        { type: QueryExprType.Param, name: CallerValueName.Project },
        { type: QueryExprType.Field, name: 'project_id' },
      ],
    });
    await user.click(chip(CallerValueName.Project));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('combobox', { name: TYPE })).toBeInTheDocument();

    await pick(user, dialog, OPERATOR, /operatorco$/);

    expect(within(dialog).queryByRole('combobox', { name: TYPE })).toBeNull();
    expect(within(dialog).getByRole('textbox', { name: VALUE })).toHaveValue('');
    expect(applyButton(dialog)).toBeDisabled();

    await pick(user, dialog, COLUMN, /cost/);
    expect(within(dialog).queryByRole('combobox', { name: TYPE })).toBeNull();
  });
});

describe('RowAccessEditor — JSON', () => {
  test('opens a predicate the builder cannot hold as JSON, unchanged and with a note', () => {
    renderEditor(NESTED);

    expect(screen.getByRole('textbox', { name: 'json' })).toHaveValue(JSON.stringify(NESTED, null, 2));
    expect(screen.getByText(AnalyticsTableAccessI18nKey.RowsNotBuildable)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  test('asks before leaving JSON the builder cannot hold: staying changes nothing, switching starts empty', async () => {
    const user = userEvent.setup();
    renderEditor(NESTED);

    await user.click(view(AnalyticsTableAccessI18nKey.RowsBuilder));
    await user.click(await screen.findByRole('button', { name: AnalyticsTableAccessI18nKey.SwitchToBuilderCancel }));
    expect(screen.getByRole('textbox', { name: 'json' })).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();

    await user.click(view(AnalyticsTableAccessI18nKey.RowsBuilder));
    await user.click(await screen.findByRole('button', { name: AnalyticsTableAccessI18nKey.SwitchToBuilderConfirm }));
    expect(addButton()).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('converts JSON the builder can hold without a question', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(view(AnalyticsTableAccessI18nKey.RowsJson));
    await user.click(screen.getByRole('textbox', { name: 'json' }));
    await user.paste(JSON.stringify(group(QueryLogicalOperator.Or, eq('project_id', 'A'), eq('project_id', 'B'))));
    await user.click(view(AnalyticsTableAccessI18nKey.RowsBuilder));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(chip("'A'")).toBeInTheDocument();
    expect(chip("'B'")).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'OR' })).toBeChecked();
  });

  test('states text that is not a filter and reports no filter for it', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(view(AnalyticsTableAccessI18nKey.RowsJson));
    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RowsJsonInvalid)).toBeNull();
    await user.click(screen.getByRole('textbox', { name: 'json' }));
    await user.paste('nonsense');

    expect(screen.getByText(AnalyticsTableAccessI18nKey.RowsJsonInvalid)).toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  test('highlights the field the service refused', () => {
    renderEditor(NESTED, 'project_id');

    expect(findMatches.mock.lastCall?.[0]).toContain('project_id');
    expect(createDecorationsCollection).toHaveBeenLastCalledWith([
      expect.objectContaining({ options: expect.objectContaining({ className: 'row-limit-field-error' }) }),
    ]);
  });
});
