import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ICellRendererParams } from 'ag-grid-community';
import { describe, expect, test, vi } from 'vitest';

import CheckboxNameCellRenderer from '../CheckboxNameCellRenderer';

const renderRenderer = (isSelected: boolean, setSelected = vi.fn()) => {
  const params = {
    value: 'Claude Opus',
    data: { name: 'claude-opus' },
    node: { id: 'row-1', isSelected: () => isSelected, setSelected },
    groupName: 'deployments',
    idField: 'name',
  } as unknown as ICellRendererParams & { groupName: string; idField: string };

  render(<CheckboxNameCellRenderer {...params} />);
  return { setSelected };
};

describe('CheckboxNameCellRenderer', () => {
  test('shows the name with a checkbox labelled by it', () => {
    renderRenderer(false);

    expect(screen.getByRole('checkbox', { name: 'Claude Opus' })).toBeInTheDocument();
  });

  test('shows the avatar initials while the row is not selected', () => {
    renderRenderer(false);

    expect(screen.getByText('CO')).toBeInTheDocument();
  });

  test('hides the avatar and checks the box once the row is selected', () => {
    renderRenderer(true);

    expect(screen.queryByText('CO')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  test('selects the row without clearing the others when the box is checked', async () => {
    const user = userEvent.setup();
    const { setSelected } = renderRenderer(false);

    await user.click(screen.getByRole('checkbox'));

    expect(setSelected).toHaveBeenCalledWith(true, false, 'checkboxSelected');
  });

  test('deselects the row when a checked box is unchecked', async () => {
    const user = userEvent.setup();
    const { setSelected } = renderRenderer(true);

    await user.click(screen.getByRole('checkbox'));

    expect(setSelected).toHaveBeenCalledWith(false, false, 'checkboxSelected');
  });
});
