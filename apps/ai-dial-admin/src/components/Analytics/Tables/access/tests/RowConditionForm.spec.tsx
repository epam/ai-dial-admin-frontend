import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { FilterChipOperator } from '@/src/components/Analytics/QueryBuilder/Chips/models';
import { OperandType, RowConditionValues } from '@/src/components/Analytics/Tables/access/models';
import { createCondition } from '@/src/components/Analytics/Tables/access/row-condition';
import RowConditionForm from '@/src/components/Analytics/Tables/access/RowConditionForm';
import { QueryChipsI18nKey } from '@/src/constants/i18n';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

const FIELDS: AnalyticsEntityField[] = [
  { name: 'region', source: 'events', type: AnalyticsFieldType.String },
  { name: 'kind', source: 'events', type: AnalyticsFieldType.Enum, enum_values: ['a', 'b'] },
  { name: 'is_open', source: 'events', type: AnalyticsFieldType.Boolean },
];

const TYPE = /OperandType/;
const VALUE = /QueryChips.Value/;
const onChange = vi.fn();

const renderForm = (values: Partial<RowConditionValues>) =>
  render(<RowConditionForm values={{ ...createCondition(), ...values }} fields={FIELDS} onChange={onChange} />);

beforeEach(() => vi.clearAllMocks());

describe('RowConditionForm', () => {
  test('offers Type for a text column compared for equality, and not for an enum column', () => {
    const { unmount } = renderForm({ field: 'region' });
    expect(screen.getByRole('combobox', { name: TYPE })).toBeInTheDocument();
    unmount();

    renderForm({ field: 'kind' });
    expect(screen.queryByRole('combobox', { name: TYPE })).toBeNull();
  });

  test.each([
    ['the values of an enum column', 'kind', ['a', 'b']],
    ['true and false for a boolean column', 'is_open', [QueryChipsI18nKey.ValueTrue, QueryChipsI18nKey.ValueFalse]],
  ])('offers %s', async (_name, field, expected) => {
    const user = userEvent.setup();
    renderForm({ field });
    await user.click(screen.getByRole('combobox', { name: VALUE }));

    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(expected);
  });

  test('splits a typed list into its items', async () => {
    const user = userEvent.setup();
    renderForm({ field: 'region', operator: FilterChipOperator.InList });
    await user.click(screen.getByRole('textbox', { name: VALUE }));
    await user.paste('EU, US');

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ values: ['EU', 'US'] }));
  });

  test('asks for no value for an is-empty check', () => {
    renderForm({ field: 'region', operator: FilterChipOperator.IsEmpty });

    expect(screen.queryByRole('textbox', { name: VALUE })).toBeNull();
    expect(screen.queryByRole('combobox', { name: VALUE })).toBeNull();
  });

  test('offers the two caller values instead of a text box', async () => {
    const user = userEvent.setup();
    renderForm({ field: 'region', operandType: OperandType.CallerValue });
    expect(screen.queryByRole('textbox', { name: VALUE })).toBeNull();
    await user.click(screen.getByRole('combobox', { name: VALUE }));

    expect(await screen.findAllByRole('option')).toHaveLength(2);
  });
});
