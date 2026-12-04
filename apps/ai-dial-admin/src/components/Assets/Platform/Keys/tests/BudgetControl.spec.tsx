import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { useState } from 'react';

import BudgetControl from '@/src/components/Assets/Platform/Keys/BudgetControl';
import { KeysI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { KeyBudgetOption } from '@/src/models/dial/key-budget';
import { KeyBudget } from '@/src/models/dial/resource';

const PROJECT: KeyBudgetOption = { name: 'apps', policy: 'IMF/apps', costObject: 'IMF' };
const GLOBAL: KeyBudgetOption = { name: 'shared', policy: 'shared', costObject: '' };
const OPTIONS = [PROJECT, GLOBAL];

interface HostProps {
  initial?: KeyBudget;
  assignments?: KeyBudgetOption[];
  isRequired?: boolean;
  isDisabled?: boolean;
  onChange?: (budget?: KeyBudget) => void;
}

// Keeps the budget controlled as the screens do, so edits are reflected back into the controls.
const Host = ({ initial, assignments = OPTIONS, isRequired = true, isDisabled, onChange }: HostProps) => {
  const [budget, setBudget] = useState<KeyBudget | undefined>(initial);
  return (
    <BudgetControl
      budget={budget}
      assignments={assignments}
      isRequired={isRequired}
      isDisabled={isDisabled}
      onChange={(next) => {
        setBudget(next);
        onChange?.(next);
      }}
    />
  );
};

const renderControl = (props?: HostProps) => render(<Host {...props} />);

const getPolicy = () => screen.getByRole('combobox', { name: new RegExp(`^${KeysI18nKey.BudgetPolicyLabel}`) });
const getCostObject = () => screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });
const pick = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(getPolicy());
  await user.click(screen.getByRole('option', { name }));
};

describe('BudgetControl', () => {
  test('shows no cost object until an assignment is picked', () => {
    renderControl();

    expect(getPolicy()).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })).toBeNull();
  });

  test('a project assignment sets its cost object and shows it read-only', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderControl({ onChange });

    await pick(user, 'IMF/apps');

    expect(onChange).toHaveBeenCalledWith({ policy: 'IMF/apps', costObject: 'IMF' });
    expect(getCostObject()).toHaveValue('IMF');
    expect(getCostObject()).toBeDisabled();
  });

  test('a global assignment asks for the cost object and reports what is typed', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderControl({ onChange });

    await pick(user, 'shared');
    expect(getCostObject()).toBeEnabled();
    expect(getCostObject()).toHaveValue('');

    await user.type(getCostObject(), 'IMF');

    expect(onChange).toHaveBeenLastCalledWith({ policy: 'shared', costObject: 'IMF' });
  });

  test('a malformed cost object shows the path error', async () => {
    const user = userEvent.setup();
    renderControl({ initial: { policy: 'shared', costObject: '' } });

    await user.type(getCostObject(), 'a b');

    expect(getCostObject()).toBeInvalid();
    expect(screen.getByText(PolicyAssignmentsI18nKey.InvalidPathElement)).toBeTruthy();
  });

  test('keeps a typed cost object when switching between global assignments', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderControl({
      initial: { policy: 'shared', costObject: 'IMF' },
      assignments: [GLOBAL, { name: 'other', policy: 'other', costObject: '' }],
      onChange,
    });

    await pick(user, 'other');

    expect(onChange).toHaveBeenCalledWith({ policy: 'other', costObject: 'IMF' });
  });

  test('offers No budget only when the budget is optional, and it clears the budget', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const { unmount } = renderControl({ isRequired: true });
    await user.click(getPolicy());
    expect(screen.queryByRole('option', { name: KeysI18nKey.BudgetNone })).toBeNull();
    unmount();

    renderControl({ isRequired: false, initial: { policy: 'IMF/apps', costObject: 'IMF' }, onChange });
    await pick(user, KeysI18nKey.BudgetNone);

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  test('keeps a stored policy that no assignment owns selectable and its cost object read-only', () => {
    renderControl({ initial: { policy: 'IMF/gone', costObject: 'IMF' } });

    expect(getPolicy()).toHaveAccessibleName(new RegExp('IMF/gone'));
    expect(getCostObject()).toHaveValue('IMF');
    expect(getCostObject()).toBeDisabled();
  });

  test('marks the policy field required only when a budget is required', () => {
    const { unmount } = renderControl({ isRequired: true });
    expect(getPolicy()).toHaveAccessibleName(/\(required\)/);
    unmount();

    renderControl({ isRequired: false });
    expect(getPolicy()).not.toHaveAccessibleName(/\(required\)/);
  });

  test('shows the empty state when no assignment exists', async () => {
    const user = userEvent.setup();
    renderControl({ assignments: [] });

    await user.click(getPolicy());

    expect(screen.getByText(KeysI18nKey.BudgetNoAssignments)).toBeTruthy();
  });

  test('is read-only when disabled', () => {
    renderControl({ initial: { policy: 'shared', costObject: 'IMF' }, isDisabled: true });

    expect(getPolicy()).toBeDisabled();
    expect(getCostObject()).toBeDisabled();
  });
});
