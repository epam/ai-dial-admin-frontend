import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import ColumnPickerSelect from '@/src/components/Analytics/Common/ColumnPicker/ColumnPickerSelect';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';

const field = (name: string, tag?: string): AnalyticsEntityField => ({
  name,
  source: name,
  type: AnalyticsFieldType.String,
  tag,
});

const FIELDS = [field('chat_id', 'identity'), field('traces', 'identity'), field('deployments', 'deployment')];

const renderSelect = (props: Partial<React.ComponentProps<typeof ColumnPickerSelect>> = {}) => {
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(
    <ColumnPickerSelect
      id="key"
      ariaLabel="Ordering key"
      label="Ordering key"
      placeholder="Select ordering key"
      fields={FIELDS}
      selected={[]}
      onChange={onChange}
      {...props}
    />,
  );
  return { user, onChange };
};

const trigger = () => screen.getByRole('combobox', { name: 'Ordering key' });
const panel = () => screen.findByRole('dialog', { name: 'Ordering key' });

describe('ColumnPickerSelect — one column', () => {
  test('shows the placeholder until a column is chosen, then the column name', () => {
    renderSelect();
    expect(screen.getByPlaceholderText('Select ordering key')).toBeInTheDocument();
  });

  test('shows the chosen column name', () => {
    renderSelect({ selected: ['traces'] });

    expect(trigger()).toHaveValue('traces');
  });

  test('opens the grouped panel, and choosing a column reports it and closes the panel', async () => {
    const { user, onChange } = renderSelect();

    await user.click(trigger());
    expect(await panel()).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /deployments/ }));

    expect(onChange).toHaveBeenCalledWith(['deployments']);
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Ordering key' })).toBeNull());
  });
});

describe('ColumnPickerSelect — trigger accessibility', () => {
  test.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('%s on the focused trigger opens the panel', async (_label, key) => {
    const { user } = renderSelect();

    trigger().focus();
    await user.keyboard(key);

    expect(await panel()).toBeInTheDocument();
  });

  test('the trigger tells assistive technology that it opens a dialog and whether it is open', async () => {
    const { user } = renderSelect();

    expect(trigger()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');

    await user.click(trigger());
    await panel();

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  test('Enter closes an open panel again', async () => {
    const { user } = renderSelect({ isMultiple: true });

    trigger().focus();
    await user.keyboard('{Enter}');
    const dialog = await panel();
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    trigger().focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Ordering key' })).toBeNull());
  });
});

describe('ColumnPickerSelect — several columns', () => {
  test('shows the chosen columns as tags in the order they were chosen', () => {
    renderSelect({ isMultiple: true, selected: ['traces', 'chat_id'] });

    expect(screen.getAllByText(/^(traces|chat_id)$/).map((tag) => tag.textContent)).toEqual(['traces', 'chat_id']);
  });

  test('keeps the panel open while columns are checked', async () => {
    const { user, onChange } = renderSelect({ isMultiple: true });

    await user.click(trigger());
    await panel();
    await user.click(screen.getByRole('checkbox', { name: 'chat_id' }));

    expect(onChange).toHaveBeenCalledWith(['chat_id']);
    expect(screen.getByRole('dialog', { name: 'Ordering key' })).toBeInTheDocument();
  });
});

describe('ColumnPickerSelect — field', () => {
  test('shows the validation message and ties it to the field', () => {
    renderSelect({ error: 'Pick a key' });

    expect(screen.getByText('Pick a key')).toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-describedby', screen.getByText('Pick a key').id);
  });

  test('offers a search field in the panel when asked', async () => {
    const { user } = renderSelect({ isSearchable: true });

    await user.click(trigger());
    await panel();

    expect(screen.getByRole('textbox', { name: 'Basic.Search' })).toBeInTheDocument();
  });
});
