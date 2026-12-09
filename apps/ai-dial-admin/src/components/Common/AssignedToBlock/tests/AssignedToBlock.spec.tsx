import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import AssignedToBlock from '@/src/components/Common/AssignedToBlock/AssignedToBlock';
import { AssignedGroup } from '@/src/components/Common/AssignedToBlock/models';

const GROUPS: AssignedGroup[] = [
  { key: 'email', label: 'Emails', tags: [{ key: 'e1', label: 'a@x.com', removeLabel: 'Remove a@x.com' }] },
  { key: 'roles', label: 'Roles', tags: [] },
  { key: 'custom', label: 'Claims', tags: [{ key: 'c1', label: 'dept = eng', removeLabel: 'Remove dept = eng' }] },
];

const renderBlock = (props?: { groups?: AssignedGroup[]; isReadonly?: boolean }) => {
  const onRemove = vi.fn();
  const onClearAll = vi.fn();
  render(
    <AssignedToBlock
      title="Assigned to"
      clearLabel="Clear all"
      groups={GROUPS}
      onRemove={onRemove}
      onClearAll={onClearAll}
      {...props}
    />,
  );
  return { onRemove, onClearAll };
};

describe('AssignedToBlock', () => {
  test('shows a labelled row for each group that has tags and none for an empty group', () => {
    renderBlock();

    const block = screen.getByRole('group', { name: 'Assigned to' });
    expect(within(block).getByRole('group', { name: 'Emails' })).toHaveTextContent('a@x.com');
    expect(within(block).getByRole('group', { name: 'Claims' })).toHaveTextContent('dept = eng');
    expect(within(block).queryByRole('group', { name: 'Roles' })).toBeNull();
  });

  test('renders nothing when no group has a tag', () => {
    renderBlock({ groups: GROUPS.map((group) => ({ ...group, tags: [] })) });

    expect(screen.queryByRole('group', { name: 'Assigned to' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
  });

  test('reports the key of the tag whose remove button was used', async () => {
    const user = userEvent.setup();
    const { onRemove } = renderBlock();

    await user.click(screen.getByRole('button', { name: 'Remove dept = eng' }));

    expect(onRemove).toHaveBeenCalledWith('c1');
  });

  test('reports Clear all', async () => {
    const user = userEvent.setup();
    const { onClearAll } = renderBlock();

    await user.click(screen.getByRole('button', { name: 'Clear all' }));

    expect(onClearAll).toHaveBeenCalledOnce();
  });

  test('draws Clear all without a border, with a 16px icon', () => {
    renderBlock();

    const button = screen.getByRole('button', { name: 'Clear all' });
    expect(button.className).toContain('ghost');
    expect(button.querySelector('svg')).toHaveAttribute('width', '16');
  });

  test('hides Clear all and the remove buttons when read-only', () => {
    renderBlock({ isReadonly: true });

    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Remove a@x.com' })).toBeNull();
    expect(screen.getByText('a@x.com')).toBeInTheDocument();
  });
});
