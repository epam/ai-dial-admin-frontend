import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import ActionsDropdown from '@/src/components/Common/ActionsDropdown/ActionsDropdown';
import { ActionMenuOperationI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { ActionMenuOperationDeclaration } from '@/src/models/action-menu-operations';

const onClick = vi.fn();

const item = (id: ActionMenuOperationI18nKey, isDanger?: boolean): ActionMenuOperationDeclaration<object> => ({
  id,
  label: id,
  icon: <svg aria-hidden />,
  onClick,
  isDanger,
});

const openMenu = async (items: ActionMenuOperationDeclaration<object>[]) => {
  const user = userEvent.setup();
  render(<ActionsDropdown items={items} icon={<span />} data={{}} rowIndex={0} />);
  await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Actions }));

  return user;
};

describe('ActionsDropdown', () => {
  test('renders nothing when there are no items', () => {
    const { container } = render(<ActionsDropdown items={[]} icon={<span />} />);

    expect(container).toBeEmptyDOMElement();
  });

  test('draws an entry in the primary text colour by default', async () => {
    await openMenu([item(ActionMenuOperationI18nKey.Delete)]);

    expect(screen.getByText(ActionMenuOperationI18nKey.Delete).className).toContain('text-primary');
    expect(screen.getByText(ActionMenuOperationI18nKey.Delete).className).not.toContain('text-error');
  });

  test('draws a dangerous entry in the error colour', async () => {
    await openMenu([item(ActionMenuOperationI18nKey.Delete, true)]);

    expect(screen.getByText(ActionMenuOperationI18nKey.Delete).className).toContain('text-error');
  });

  test('runs the entry with the row data and index when it is chosen', async () => {
    const user = await openMenu([item(ActionMenuOperationI18nKey.Delete, true)]);

    await user.click(await screen.findByRole('menuitem', { name: ActionMenuOperationI18nKey.Delete }));

    expect(onClick).toHaveBeenCalledWith({}, 0);
  });
});
