import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import ColumnPicker from '@/src/components/Analytics/Common/ColumnPicker/ColumnPicker';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

const field = (name: string, tag?: string, overrides?: Partial<AnalyticsEntityField>): AnalyticsEntityField => ({
  name,
  source: name,
  type: AnalyticsFieldType.String,
  tag,
  ...overrides,
});

const FIELDS = [
  field('chat_id', 'identity'),
  field('user_hash', 'identity', { sensitive: true }),
  field('cost', 'billing', { type: AnalyticsFieldType.Decimal }),
  field('raw'),
];

const renderPicker = (props: Partial<React.ComponentProps<typeof ColumnPicker>> = {}) => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(<ColumnPicker fields={FIELDS} selected={[]} onChange={onChange} {...props} />);
  return { user, onChange };
};

const groupHeader = (tag: string) => screen.getByRole('button', { name: new RegExp(tag) });

describe('ColumnPicker — layout', () => {
  test('lists the columns under their tag groups and the untagged ones after them', () => {
    renderPicker({ isMultiple: true });

    const text = document.body.textContent ?? '';
    expect(text.indexOf('identity')).toBeLessThan(text.indexOf('billing'));
    expect(text.indexOf('billing')).toBeLessThan(text.indexOf('raw'));
    ['chat_id', 'user_hash', 'cost', 'raw'].forEach((name) => expect(screen.getByText(name)).toBeInTheDocument());
  });

  test('shows each column type at the trailing edge of its row', () => {
    renderPicker({ isMultiple: true });

    expect(screen.getAllByText('string')).toHaveLength(3);
    expect(screen.getByText('decimal')).toBeInTheDocument();
  });

  test('collapses and expands a tag group', async () => {
    const { user } = renderPicker({ isMultiple: true });
    expect(groupHeader('identity')).toHaveAttribute('aria-expanded', 'true');

    await user.click(groupHeader('identity'));

    expect(groupHeader('identity')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('chat_id')).toBeNull();
    expect(screen.getByText('cost')).toBeInTheDocument();
  });
});

describe('ColumnPicker — several columns', () => {
  test('shows a checkbox on every column and nothing that selects in bulk', () => {
    renderPicker({ isMultiple: true });

    expect(screen.getAllByRole('checkbox')).toHaveLength(4);
    expect(screen.queryByRole('checkbox', { name: 'QueryChips.AllColumns' })).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'identity' })).toBeNull();
  });

  test('appends a chosen column after those already chosen, so the order is the order of choosing', async () => {
    const { user, onChange } = renderPicker({ isMultiple: true, selected: ['cost'] });

    await user.click(screen.getByRole('checkbox', { name: 'chat_id' }));

    expect(onChange).toHaveBeenCalledWith(['cost', 'chat_id']);
  });

  test('removes a column that is unchecked', async () => {
    const { user, onChange } = renderPicker({ isMultiple: true, selected: ['cost', 'chat_id'] });

    await user.click(screen.getByRole('checkbox', { name: 'cost' }));

    expect(onChange).toHaveBeenCalledWith(['chat_id']);
  });

  test('offers All and a checkbox per group, with their counts, only with bulk selection', async () => {
    const { user, onChange } = renderPicker({ isMultiple: true, hasBulkSelect: true, selected: ['chat_id'] });

    expect(screen.getByRole('checkbox', { name: 'QueryChips.AllColumns' })).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getByRole('checkbox', { name: 'identity' })).toHaveAttribute('aria-checked', 'mixed');
    expect(screen.getAllByText('QueryChips.GroupSelected')).toHaveLength(2);

    await user.click(screen.getByRole('checkbox', { name: 'identity' }));

    expect(onChange).toHaveBeenCalledWith(['chat_id', 'user_hash']);
  });
});

describe('ColumnPicker — one column', () => {
  test('shows no checkboxes and marks the chosen column', () => {
    renderPicker({ selected: ['cost'] });

    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByRole('button', { name: /cost/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /chat_id/ })).toHaveAttribute('aria-pressed', 'false');
  });

  test('chooses a column on activation, replacing the previous choice', async () => {
    const { user, onChange } = renderPicker({ selected: ['cost'] });

    await user.click(screen.getByRole('button', { name: /chat_id/ }));

    expect(onChange).toHaveBeenCalledWith(['chat_id']);
  });

  test('names a sensitive column as sensitive to assistive technology', () => {
    renderPicker();

    expect(
      within(screen.getByRole('button', { name: /user_hash/ })).getByText('QuerySourcePanel.SensitiveData'),
    ).toBeInTheDocument();
  });
});

describe('ColumnPicker — search', () => {
  test('narrows the columns by name and keeps the group of a matching column', async () => {
    const { user } = renderPicker({ isSearchable: true });

    await user.type(screen.getByRole('textbox', { name: 'Basic.Search' }), 'hash');

    expect(screen.getByRole('button', { name: /user_hash/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /chat_id/ })).toBeNull();
    expect(groupHeader('identity')).toBeInTheDocument();
    expect(screen.queryByText('cost')).toBeNull();
  });

  test('says so when nothing matches', async () => {
    const { user } = renderPicker({ isSearchable: true });

    await user.type(screen.getByRole('textbox', { name: 'Basic.Search' }), 'zzz');

    expect(screen.getByText('Entities.NoResults')).toBeInTheDocument();
  });

  test('offers no search field unless asked', () => {
    renderPicker();

    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
