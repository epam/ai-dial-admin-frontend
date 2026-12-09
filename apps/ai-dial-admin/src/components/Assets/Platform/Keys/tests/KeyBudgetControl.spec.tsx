import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import KeyBudgetControl from '@/src/components/Assets/Platform/Keys/KeyBudgetControl';
import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { KeysI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { appContextMock } from '@/test-mocks/app-context';
import { createKeyPolicyDraft } from '@/src/utils/keys/budget';

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2'], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-package-options', () => ({
  usePackageOptions: () => ({ packages: [], isLoading: false }),
}));

const DRAFT: KeyPolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 10 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

const renderControl = (props: Partial<Parameters<typeof KeyBudgetControl>[0]> = {}) => {
  const onChange = vi.fn();
  render(<KeyBudgetControl keyName="my-key" isRequired={false} onChange={onChange} {...props} />);
  return onChange;
};

const limitSwitch = () => screen.getByRole('switch', { name: new RegExp(KeysI18nKey.LimitSpendingLabel) });
const perModel = () => screen.getByRole('checkbox', { name: new RegExp(KeysI18nKey.PerModelLabel) });
const costObject = () => screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });

describe('KeyBudgetControl', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  describe('without a budget', () => {
    test('shows the switch off and no policy fields', () => {
      renderControl();

      expect(limitSwitch()).not.toBeChecked();
      expect(limitSwitch()).toBeEnabled();
      expect(screen.queryByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })).toBeNull();
      expect(screen.queryByRole('checkbox', { name: new RegExp(KeysI18nKey.PerModelLabel) })).toBeNull();
    });

    test('turning the switch on starts an empty policy', async () => {
      const onChange = renderControl();

      await userEvent.setup().click(limitSwitch());

      expect(onChange).toHaveBeenCalledWith(createKeyPolicyDraft());
    });
  });

  describe('with a budget', () => {
    test('shows the fields of the policy', () => {
      renderControl({ draft: DRAFT });

      expect(limitSwitch()).toBeChecked();
      expect(costObject()).toHaveValue('IMF');
      expect(screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount })).toHaveValue(10);
      expect(perModel()).not.toBeChecked();
    });

    test('turning the switch off clears the policy', async () => {
      const onChange = renderControl({ draft: DRAFT });

      await userEvent.setup().click(limitSwitch());

      expect(onChange).toHaveBeenCalledWith(undefined);
    });

    test('writes an edited cost object into the draft', () => {
      const onChange = renderControl({ draft: DRAFT });

      fireEvent.change(costObject(), { target: { value: 'EDU' } });

      expect(onChange).toHaveBeenCalledWith({ ...DRAFT, costObject: 'EDU' });
    });

    test('writes per model into the draft as per subject and per object', async () => {
      const onChange = renderControl({ draft: DRAFT });

      await userEvent.setup().click(perModel());

      expect(onChange).toHaveBeenCalledWith({ ...DRAFT, sharing: { isPerSubject: true, isPerObject: true } });
    });

    test('shows per model ticked for a policy kept per object', () => {
      renderControl({ draft: { ...DRAFT, sharing: { isPerSubject: true, isPerObject: true } } });

      expect(perModel()).toBeChecked();
    });

    test('says so when the key name cannot make the policy name', () => {
      renderControl({ draft: DRAFT, keyName: 'my key' });

      expect(screen.getByText(KeysI18nKey.PolicyNameInvalid)).toBeInTheDocument();
    });

    test('says nothing about a key name that makes a valid policy name', () => {
      renderControl({ draft: DRAFT });

      expect(screen.queryByText(KeysI18nKey.PolicyNameInvalid)).toBeNull();
    });

    test('locks every control when disabled', () => {
      renderControl({ draft: DRAFT, isDisabled: true });

      expect(limitSwitch()).toBeDisabled();
      expect(costObject()).toBeDisabled();
      expect(perModel()).toBeDisabled();
    });
  });

  describe('when a budget is required', () => {
    test('locks the switch on and shows the fields before anything is entered', () => {
      renderControl({ isRequired: true });

      expect(limitSwitch()).toBeChecked();
      expect(limitSwitch()).toBeDisabled();
      expect(costObject()).toHaveValue('');
      expect(screen.getByText(KeysI18nKey.LimitSpendingRequiredCaption)).toBeInTheDocument();
    });

    test('writes what is entered into a new draft', () => {
      const onChange = renderControl({ isRequired: true });

      fireEvent.change(costObject(), { target: { value: 'IMF' } });

      expect(onChange).toHaveBeenCalledWith({ ...createKeyPolicyDraft(), costObject: 'IMF' });
    });
  });
});
