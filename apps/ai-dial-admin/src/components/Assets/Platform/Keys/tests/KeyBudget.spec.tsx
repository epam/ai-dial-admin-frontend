import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { KeysI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { KeyBudgetOptions, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { appContextMock } from '@/test-mocks/app-context';
import KeyBudgetTab from '../KeyBudget';

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2'], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-package-options', () => ({
  usePackageOptions: () => ({ packages: [], isLoading: false }),
}));

const OFF: KeyBudgetOptions = { mode: SpendingLimitMode.Off };

const DRAFT: KeyPolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 10 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};
const PER_MODEL: KeyPolicyDraft = { ...DRAFT, sharing: { isPerSubject: true, isPerObject: true } };

const KEY = { name: 'my-key', path: 'my-key', folderId: '' } as unknown as DialKeyResource;

const renderTab = (
  props: { policy?: KeyPolicyDraft; budgetOptions?: KeyBudgetOptions; shouldCopyCounters?: boolean } = {},
) => {
  const onChangePolicy = vi.fn();
  const onChangeShouldCopyCounters = vi.fn();
  render(
    <KeyBudgetTab
      asset={KEY}
      policy={props.policy}
      budgetOptions={props.budgetOptions ?? OFF}
      shouldCopyCounters={props.shouldCopyCounters ?? false}
      onChangePolicy={onChangePolicy}
      onChangeShouldCopyCounters={onChangeShouldCopyCounters}
    />,
  );
  return { onChangePolicy, onChangeShouldCopyCounters };
};

const limitSwitch = () => screen.getByRole('switch', { name: new RegExp(KeysI18nKey.LimitSpendingLabel) });
const costObject = () => screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });
const copyCounters = () => screen.queryByRole('checkbox', { name: new RegExp(KeysI18nKey.CopyCountersLabel) });

describe('KeyBudgetTab', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the policy fields of a key that has a budget', () => {
    renderTab({ policy: DRAFT });

    expect(limitSwitch()).toBeChecked();
    expect(costObject()).toHaveValue('IMF');
    expect(screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount })).toHaveValue(10);
  });

  test('shows the switch off and nothing else for a key without a budget', () => {
    renderTab();

    expect(limitSwitch()).not.toBeChecked();
    expect(screen.queryByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })).toBeNull();
    expect(copyCounters()).toBeNull();
  });

  test('reports an edited policy field', () => {
    const { onChangePolicy } = renderTab({ policy: DRAFT });

    fireEvent.change(costObject(), { target: { value: 'EDU' } });

    expect(onChangePolicy).toHaveBeenCalledWith({ ...DRAFT, costObject: 'EDU' });
  });

  test('turning the switch off reports no policy', async () => {
    const { onChangePolicy } = renderTab({ policy: DRAFT });

    await userEvent.setup().click(limitSwitch());

    expect(onChangePolicy).toHaveBeenCalledWith(undefined);
  });

  test('turning the switch on for a key without a budget reports an empty policy', async () => {
    const { onChangePolicy } = renderTab();

    await userEvent.setup().click(limitSwitch());

    expect(onChangePolicy).toHaveBeenCalledWith(expect.objectContaining({ costObject: '' }));
  });

  test.each([SpendingLimitMode.Shadow, SpendingLimitMode.Enforce])(
    'locks the switch on when the spending mode is %s',
    (mode) => {
      renderTab({ policy: DRAFT, budgetOptions: { mode } });

      expect(limitSwitch()).toBeChecked();
      expect(limitSwitch()).toBeDisabled();
    },
  );

  describe("keep this period's spend", () => {
    test('is hidden while there is no budget', () => {
      renderTab();

      expect(copyCounters()).toBeNull();
    });

    test('is off by default, and reports toggling it', async () => {
      const { onChangeShouldCopyCounters } = renderTab({ policy: DRAFT });

      expect(copyCounters()).not.toBeChecked();

      await userEvent.setup().click(copyCounters() as HTMLElement);

      expect(onChangeShouldCopyCounters).toHaveBeenCalledWith(true);
    });

    test('shows as checked when asked to copy', () => {
      renderTab({ policy: DRAFT, shouldCopyCounters: true });

      expect(copyCounters()).toBeChecked();
    });

    test('is unchecked and disabled, with the reason, while spending is counted per model', () => {
      renderTab({ policy: PER_MODEL, shouldCopyCounters: true });

      expect(copyCounters()).not.toBeChecked();
      expect(copyCounters()).toBeDisabled();
      expect(screen.getByText(KeysI18nKey.CopyCountersPerModelCaption)).toBeInTheDocument();
    });
  });

  test('is read-only for a read-only administrator', () => {
    appContextMock.set({ isReadOnlyAdmin: true });

    renderTab({ policy: DRAFT });

    expect(limitSwitch()).toBeDisabled();
    expect(costObject()).toBeDisabled();
    expect(copyCounters()).toBeDisabled();
  });
});
