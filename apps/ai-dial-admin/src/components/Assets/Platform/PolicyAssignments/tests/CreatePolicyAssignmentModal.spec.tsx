import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createPolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import CreatePolicyAssignmentModal from '@/src/components/Assets/Platform/PolicyAssignments/CreatePolicyAssignmentModal';
import { useAttachableBudgets } from '@/src/components/Assets/Platform/PolicyAssignments/use-attachable-budgets';
import { BasicI18nKey, ButtonsI18nKey, PolicyAssignmentsI18nKey, SubjectControlI18nKey } from '@/src/constants/i18n';
import { SaveValidationContextProvider } from '@/src/context/SaveValidationContext';
import { PolicyKind, PolicyQuantity } from '@/src/models/dial/policy';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';

vi.unmock('@/src/context/SaveValidationContext');

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions');
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2', 'm3'], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-attachable-budgets', () => ({
  useAttachableBudgets: vi.fn(() => ({ budgets: [], isLoading: false })),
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
    expect(screen.getByRole('radio', { name: SubjectControlI18nKey.Everyone })).toBeChecked();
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

    await user.click(screen.getByRole('radio', { name: SubjectControlI18nKey.Specified }));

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
      subject: { mode: SubjectMode.Everyone, tags: [] },
      deployments: { mode: DeploymentsMode.All, names: [] },
      sharing: { isPerSubject: true, isPerObject: false },
    });
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
    expect(navigationMock.router.push).toHaveBeenCalledOnce();
  });

  test('offers sharing on the deployments step only, per person by default', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    expect(screen.queryByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject })).toBeNull();

    await user.click(nextButton());

    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject })).not.toBeChecked();
    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingSummarySubject)).toBeTruthy();
  });

  test('keeps the sharing choice when switching the deployments option', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject }));
    await user.click(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsSpecific }));

    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject })).toBeChecked();
  });

  test('words the summary per model while all models is chosen', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject }));
    await user.click(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject }));

    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingSummaryModel)).toBeTruthy();
  });

  test('creates a pool when both checkboxes are unchecked, and stays creatable', async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject }));
    expect(createButton()).toBeEnabled();
    await user.click(createButton());

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(createPolicyAssignment).toHaveBeenCalledWith(
      expect.objectContaining({ sharing: { isPerSubject: false, isPerObject: false } }),
    );
  });

  test('does not show the restart notice while creating', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await user.click(nextButton());

    await user.click(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject }));

    expect(screen.queryByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeNull();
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

describe('CreatePolicyAssignmentModal — caps', () => {
  const kindSelect = () => screen.getByRole('combobox', { name: /^PolicyAssignments\.Kind(?!\w)/ });
  const attachedToSelect = () => screen.getByRole('combobox', { name: /^PolicyAssignments\.AttachedTo(?!\w)/ });

  const chooseKind = async (user: ReturnType<typeof userEvent.setup>, kind: PolicyAssignmentsI18nKey) => {
    await user.click(kindSelect());
    await user.click(await screen.findByRole('option', { name: kind }));
  };

  const chooseHost = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
    await user.click(attachedToSelect());
    await user.click(await screen.findByRole('option', { name }));
  };

  const createCap = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(nextButton());
    await user.click(createButton());
    await vi.waitFor(() => expect(createPolicyAssignment).toHaveBeenCalledOnce());
    return vi.mocked(createPolicyAssignment).mock.calls[0][0];
  };

  beforeEach(() => {
    vi.mocked(createPolicyAssignment).mockResolvedValue({ success: true });
    vi.mocked(useAttachableBudgets).mockReturnValue({ budgets: ['grant-1', 'grant-2'], isLoading: false });
  });

  test('offers Budget and Cap for the kind, with Budget selected', async () => {
    const user = userEvent.setup();
    renderModal();

    expect(screen.getByText(PolicyAssignmentsI18nKey.KindBudget)).toBeTruthy();
    await user.click(kindSelect());

    expect(await screen.findByRole('option', { name: PolicyAssignmentsI18nKey.KindBudget })).toBeTruthy();
    expect(screen.getByRole('option', { name: PolicyAssignmentsI18nKey.KindCap })).toBeTruthy();
  });

  test('shows neither Attached to nor the cap hint for a budget', () => {
    renderModal();

    expect(screen.queryByRole('combobox', { name: /PolicyAssignments\.AttachedTo/ })).toBeNull();
    expect(screen.queryByText(PolicyAssignmentsI18nKey.CapHint)).toBeNull();
  });

  test('shows Attached to on None, the budgets of the cost object and the hint once Cap is chosen', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();

    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);

    expect(screen.getByText(PolicyAssignmentsI18nKey.AttachedToNone)).toBeTruthy();
    expect(screen.getByText(PolicyAssignmentsI18nKey.CapHint)).toBeTruthy();
    await user.click(attachedToSelect());
    expect(await screen.findByRole('option', { name: PolicyAssignmentsI18nKey.AttachedToNone })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'grant-1' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'grant-2' })).toBeTruthy();
  });

  test('reads the budgets of the typed cost object only while Cap is chosen', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    expect(useAttachableBudgets).toHaveBeenLastCalledWith('team-a', false);

    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);

    expect(useAttachableBudgets).toHaveBeenLastCalledWith('team-a', true);
  });

  test('says the budgets are loading in Attached to while they are being read', async () => {
    vi.mocked(useAttachableBudgets).mockReturnValue({ budgets: [], isLoading: true });
    const user = userEvent.setup();
    renderModal();
    fillProperties();

    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);

    expect(screen.getByText(BasicI18nKey.Loading)).toBeTruthy();
  });

  test('shows no loading text once the budgets are read', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();

    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);

    expect(screen.queryByText(BasicI18nKey.Loading)).toBeNull();
  });

  test('disables Attached to while the cost object is empty', async () => {
    const user = userEvent.setup();
    renderModal();

    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);

    expect(attachedToSelect()).toBeDisabled();
  });

  test('writes the chosen budget as the attachment of the cap', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);
    await chooseHost(user, 'grant-1');

    const entity = await createCap(user);

    expect(entity).toMatchObject({
      name: 'budget-one',
      costObject: 'team-a',
      kind: PolicyKind.CAP,
      attachedTo: 'grant-1',
    });
  });

  test('creates a standalone cap when Attached to stays on None', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);

    const entity = await createCap(user);

    expect(entity.kind).toBe(PolicyKind.CAP);
    expect(entity.attachedTo).toBeUndefined();
  });

  test('puts Attached to back on None when the cost object changes', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);
    await chooseHost(user, 'grant-1');
    expect(screen.getByText('grant-1')).toBeTruthy();

    fireEvent.change(costObjectInput(), { target: { value: 'team-b' } });

    expect(screen.getByText(PolicyAssignmentsI18nKey.AttachedToNone)).toBeTruthy();
  });

  test('hides Attached to and drops the choice when the kind goes back to Budget', async () => {
    const user = userEvent.setup();
    renderModal();
    fillProperties();
    await chooseKind(user, PolicyAssignmentsI18nKey.KindCap);
    await chooseHost(user, 'grant-2');

    await chooseKind(user, PolicyAssignmentsI18nKey.KindBudget);

    expect(screen.queryByRole('combobox', { name: /PolicyAssignments\.AttachedTo/ })).toBeNull();
    expect(screen.queryByText(PolicyAssignmentsI18nKey.CapHint)).toBeNull();
    const entity = await createCap(user);
    expect(entity.kind).toBe(PolicyKind.BUDGET);
    expect(entity.attachedTo).toBeUndefined();
  });
});
