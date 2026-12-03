import { appContextMock } from '@/test-mocks/app-context';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { KeysI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { KeyBudgetOptions } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import KeyBudgetTab from '../KeyBudget';

const OPTIONS: KeyBudgetOptions = {
  mode: SpendingLimitMode.Off,
  assignments: [
    { name: 'apps', policy: 'IMF/apps', costObject: 'IMF' },
    { name: 'gold', policy: 'IMF/gold', costObject: 'IMF' },
  ],
};

const baseKey = { name: 'my-key', path: 'my-key', folderId: '' } as unknown as DialKeyResource;
const boundKey = { ...baseKey, budget: { policy: 'IMF/apps', costObject: 'IMF' } };

const renderTab = (
  asset: DialKeyResource = boundKey,
  props: { budgetOptions?: KeyBudgetOptions; shouldCopyCounters?: boolean } = {},
) => {
  const onChange = vi.fn();
  const onChangeShouldCopyCounters = vi.fn();
  render(
    <KeyBudgetTab
      asset={asset}
      budgetOptions={props.budgetOptions ?? OPTIONS}
      shouldCopyCounters={props.shouldCopyCounters ?? false}
      onChange={onChange}
      onChangeShouldCopyCounters={onChangeShouldCopyCounters}
    />,
  );
  return { onChange, onChangeShouldCopyCounters };
};

const getPolicy = () => screen.getByRole('combobox', { name: new RegExp(`^${KeysI18nKey.BudgetPolicyLabel}`) });
const getCopyCounters = () => screen.queryByRole('checkbox', { name: new RegExp(KeysI18nKey.CopyCountersLabel) });

describe('KeyBudgetTab', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the assignment and cost object of a bound key', () => {
    renderTab();

    expect(getPolicy()).toHaveAccessibleName(/IMF\/apps/);
    expect(screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })).toHaveValue('IMF');
  });

  test('shows the stored policy when no listed assignment owns it', () => {
    renderTab({ ...baseKey, budget: { policy: 'IMF/gone', costObject: 'IMF' } } as DialKeyResource);

    expect(getPolicy()).toHaveAccessibleName(/IMF\/gone/);
    expect(screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })).toHaveValue('IMF');
  });

  test('rebinding reports the key with the new budget', async () => {
    const user = userEvent.setup();
    const { onChange } = renderTab();

    await user.click(getPolicy());
    await user.click(screen.getByRole('option', { name: 'IMF/gold' }));

    expect(onChange).toHaveBeenCalledWith({ ...boundKey, budget: { policy: 'IMF/gold', costObject: 'IMF' } });
  });

  test('clearing the budget of an optional key reports the key without a budget', async () => {
    const user = userEvent.setup();
    const { onChange } = renderTab();

    await user.click(getPolicy());
    await user.click(screen.getByRole('option', { name: KeysI18nKey.BudgetNone }));

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ budget: undefined }));
  });

  test('does not offer clearing when the spending mode requires a budget', async () => {
    const user = userEvent.setup();
    renderTab(boundKey, { budgetOptions: { ...OPTIONS, mode: SpendingLimitMode.Enforce } });

    await user.click(getPolicy());

    expect(screen.queryByRole('option', { name: KeysI18nKey.BudgetNone })).toBeNull();
  });

  test('hides the keep-spend checkbox while no budget is chosen', () => {
    renderTab(baseKey);

    expect(getCopyCounters()).toBeNull();
  });

  test('shows the keep-spend checkbox for a bound key, off by default, and reports toggling it', async () => {
    const user = userEvent.setup();
    const { onChangeShouldCopyCounters } = renderTab();

    expect(getCopyCounters()).not.toBeChecked();

    await user.click(getCopyCounters() as HTMLElement);

    expect(onChangeShouldCopyCounters).toHaveBeenCalledWith(true);
  });

  test('shows the keep-spend checkbox as checked when asked to copy', () => {
    renderTab(boundKey, { shouldCopyCounters: true });

    expect(getCopyCounters()).toBeChecked();
  });

  test('is read-only for a read-only administrator', () => {
    appContextMock.set({ isReadOnlyAdmin: true });

    renderTab();

    expect(getPolicy()).toBeDisabled();
    expect(getCopyCounters()).toBeDisabled();
  });
});
