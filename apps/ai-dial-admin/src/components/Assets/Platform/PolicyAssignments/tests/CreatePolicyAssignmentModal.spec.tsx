import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createPolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import {
  DeploymentsMode,
  LimitWindow,
  SubjectKind,
} from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import CreatePolicyAssignmentModal from '@/src/components/Assets/Platform/PolicyAssignments/CreatePolicyAssignmentModal';
import { ButtonsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';

vi.unmock('@/src/context/SaveValidationContext');

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions');
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2', 'm3'], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-package-options', () => ({
  usePackageOptions: () => ({ packages: [{ name: 'engineering' }], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/PackagePicker', () => ({
  default: ({ onChange }: { onChange: (name: string) => void }) => (
    <button type="button" onClick={() => onChange('engineering')}>
      pick-engineering
    </button>
  ),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/DeploymentsPicker', () => ({
  default: ({ selected, onChange }: { selected: string[]; onChange: (names: string[]) => void }) => (
    <button type="button" onClick={() => onChange([...selected, 'm2'])}>
      pick-m2
    </button>
  ),
}));

const nameInput = () => screen.getByRole('textbox', { name: /entityfields.id/i });
const costObjectInput = () => screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });
const amountInput = () => screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount });
const nextButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Next });
const createButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Create });

const renderModal = (names: string[] = []) => {
  const onClose = vi.fn();
  render(
    <SaveValidationContextProvider>
      <CreatePolicyAssignmentModal isOpen names={names} onClose={onClose} />
    </SaveValidationContextProvider>,
  );
  return { onClose };
};

const fillProperties = () => {
  fireEvent.change(nameInput(), { target: { value: 'budget-one' } });
  fireEvent.change(costObjectInput(), { target: { value: 'team-a' } });
  fireEvent.change(amountInput(), { target: { value: '100' } });
};

describe('CreatePolicyAssignmentModal', () => {
  beforeEach(() => {
    vi.mocked(createPolicyAssignment).mockResolvedValue({ success: true });
  });

  test('starts blank with one monthly limit row and everyone selected', () => {
    renderModal();

    expect(costObjectInput()).toHaveValue('');
    expect(screen.getByText(PolicyAssignmentsI18nKey.LimitMonthSuffix)).toBeTruthy();
    expect(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.SubjectEveryone })).toBeChecked();
    expect(nextButton()).toBeDisabled();
  });

  test('keeps Next disabled until name, cost object and a positive limit are entered', () => {
    renderModal();
    fireEvent.change(nameInput(), { target: { value: 'budget-one' } });
    fireEvent.change(costObjectInput(), { target: { value: 'team-a' } });
    expect(nextButton()).toBeDisabled();

    fireEvent.change(amountInput(), { target: { value: '100' } });

    expect(nextButton()).toBeEnabled();
  });

  test('rejects a name that already exists', () => {
    renderModal(['budget-one']);
    fireEvent.change(nameInput(), { target: { value: 'budget-one' } });
    fireEvent.change(costObjectInput(), { target: { value: 'team-a' } });
    fireEvent.change(amountInput(), { target: { value: '100' } });

    expect(nextButton()).toBeDisabled();
  });

  test('requires at least one tag for specified users', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();

    await user.click(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.SubjectSpecified }));

    expect(nextButton()).toBeDisabled();
  });

  test('shows the all-models banner with the model count on the deployments step', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();

    await user.click(nextButton());

    expect(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsAll })).toBeChecked();
    expect(screen.getByText(PolicyAssignmentsI18nKey.AllModelsPermitted)).toBeTruthy();
    expect(createButton()).toBeEnabled();
  });

  test('keeps the edits when going back from the deployments step', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();

    await user.click(nextButton());
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));

    expect(nameInput()).toHaveValue('budget-one');
    expect(costObjectInput()).toHaveValue('team-a');
    expect(amountInput()).toHaveValue(100);
  });

  test('blocks Create for specific models until one is picked', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsSpecific }));
    expect(createButton()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'pick-m2' }));
    expect(createButton()).toBeEnabled();
  });

  test('blocks Create for an inference package until one is picked, then stores only the reference', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsPackage }));
    expect(createButton()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'pick-engineering' }));
    expect(createButton()).toBeEnabled();
    await user.click(createButton());

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(createPolicyAssignment).toHaveBeenCalledWith(
      expect.objectContaining({
        deployments: expect.objectContaining({ mode: DeploymentsMode.Package, packageName: 'engineering' }),
      }),
    );
  });

  test('creates the assignment, notifies, opens it and closes', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(createButton());

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(createPolicyAssignment).toHaveBeenCalledWith({
      name: 'budget-one',
      costObject: 'team-a',
      quantity: PolicyQuantity.COST,
      kind: PolicyKind.BUDGET,
      limits: [{ window: LimitWindow.Month, amount: 100 }],
      subject: { kind: SubjectKind.Everyone, tags: [] },
      deployments: { mode: DeploymentsMode.All, names: [] },
    });
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
    expect(navigationMock.router.push).toHaveBeenCalledOnce();
  });

  test('shows one error notification and stays open when creation fails', async () => {
    vi.mocked(createPolicyAssignment).mockResolvedValue({ success: false, errorHeader: 'Failed' });
    const user = userEvent.setup();
    const { onClose } = renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(createButton());

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(onClose).not.toHaveBeenCalled();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });
});
