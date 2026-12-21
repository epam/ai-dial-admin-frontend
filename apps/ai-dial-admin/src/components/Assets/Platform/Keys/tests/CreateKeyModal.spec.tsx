import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { createElement } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { createKey, getKeyBudgetOptions, getKeyRolesOptions } from '@/src/app/[lang]/platform-keys/actions';
import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import {
  ButtonsI18nKey,
  EntityFieldsI18nKey,
  KeysI18nKey,
  PolicyAssignmentsI18nKey,
  TabsI18nKey,
} from '@/src/constants/i18n';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { notificationMock } from '@/test-mocks/notification';
import CreateKeyModal from '../CreateKeyModal';

const GENERATED_KEY = 'created-test-key-123';

vi.mock('@/src/app/[lang]/platform-keys/actions', () => ({
  createKey: vi.fn(),
  getKeyBudgetOptions: vi.fn(),
  getKeyRolesOptions: vi.fn(),
}));

vi.mock('@/src/utils/keys/generate-key', () => ({
  generateKey: vi.fn(() => GENERATED_KEY),
}));

vi.mock('@/src/utils/open-in-new-tab', () => ({
  getUrnForEntity: vi.fn(() => '/en/platform-keys/new-key'),
}));

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2'], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-package-options', () => ({
  usePackageOptions: () => ({ packages: [], isLoading: false }),
}));

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({
    rowData,
    additionalGridOptions,
  }: {
    rowData: Array<{ name: string }>;
    additionalGridOptions: { onSelectionChanged: (event: unknown) => void };
  }) =>
    createElement(
      'div',
      null,
      rowData.map((row) =>
        createElement(
          'button',
          {
            key: row.name,
            onClick: () => additionalGridOptions.onSelectionChanged({ api: { getSelectedRows: () => [row] } }),
          },
          `select ${row.name}`,
        ),
      ),
    ),
}));

const stepButton = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

const renderModal = (onClose = vi.fn()) => {
  const mockPush = vi.fn();
  vi.mocked(useRouter).mockReturnValue({ push: mockPush } as unknown as ReturnType<typeof useRouter>);
  render(<CreateKeyModal isOpen names={[]} onClose={onClose} />);
  return { onClose, mockPush };
};

const fillDetails = () => {
  fireEvent.change(screen.getByRole('textbox', { name: /entityfields.id/i }), { target: { value: 'new-key' } });
  fireEvent.change(screen.getByRole('textbox', { name: new RegExp(EntityFieldsI18nKey.project) }), {
    target: { value: 'my-project' },
  });
};

const limitSpendingSwitch = () => screen.getByRole('switch', { name: new RegExp(KeysI18nKey.LimitSpendingLabel) });
const costObjectField = () => screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });
const amountField = () => screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount });

const goToRoles = async (user: ReturnType<typeof userEvent.setup>) => {
  fillDetails();
  await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
  await screen.findByText('select admin');
};

const goToBudget = async (user: ReturnType<typeof userEvent.setup>) => {
  await goToRoles(user);
  await user.click(screen.getByRole('button', { name: 'select admin' }));
  await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));
  await screen.findByRole('switch', { name: new RegExp(KeysI18nKey.LimitSpendingLabel) });
};

/** The fields are on screen: in `off` the switch is turned on first, in `shadow`/`enforce` it already is. */
const fillBudget = async (user: ReturnType<typeof userEvent.setup>, costObject = 'IMF') => {
  if (!screen.queryByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })) {
    await user.click(limitSpendingSwitch());
  }
  fireEvent.change(costObjectField(), { target: { value: costObject } });
  await user.type(amountField(), '10');
};

describe('CreateKeyModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getKeyRolesOptions).mockResolvedValue([{ name: 'admin' }] as never);
    vi.mocked(getKeyBudgetOptions).mockResolvedValue({ mode: SpendingLimitMode.Off });
    vi.mocked(createKey).mockResolvedValue({ success: true });
  });

  describe('Details step', () => {
    test('Creates a key with an optional free-form owner contact', async () => {
      const user = userEvent.setup();
      renderModal();
      fireEvent.change(screen.getByRole('textbox', { name: EntityFieldsI18nKey.ownerContact }), {
        target: { value: 'Team Operations' },
      });
      await goToBudget(user);
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

      expect(createKey).toHaveBeenCalledWith(expect.objectContaining({ owner: 'Team Operations' }), undefined);
      expect(await screen.findByText(GENERATED_KEY)).toBeInTheDocument();
    });

    test('Keeps the contact after a failed create', async () => {
      vi.mocked(createKey).mockResolvedValue({ success: false, errorHeader: 'Rejected', errorMessage: 'Try again' });
      const user = userEvent.setup();
      renderModal();
      fireEvent.change(screen.getByRole('textbox', { name: EntityFieldsI18nKey.ownerContact }), {
        target: { value: 'Team Operations' },
      });
      await goToBudget(user);
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));

      expect(screen.getByRole('textbox', { name: EntityFieldsI18nKey.ownerContact })).toHaveValue('Team Operations');
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Rejected', description: 'Try again' }),
      );
    });

    test('Shows the four steps with Details current', () => {
      renderModal();

      expect(stepButton(TabsI18nKey.Properties)).toHaveAttribute('aria-current', 'step');
      expect(stepButton(TabsI18nKey.Roles)).not.toHaveAttribute('aria-current');
      expect(stepButton(TabsI18nKey.Budget)).not.toHaveAttribute('aria-current');
      expect(stepButton(KeysI18nKey.KeyValueRevealTitle)).not.toHaveAttribute('aria-current');
    });

    test('Next is unavailable until name and project are filled', () => {
      renderModal();

      expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeDisabled();

      fillDetails();

      expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeEnabled();
    });

    test('Does not allow jumping to Roles from the indicator while details are invalid', async () => {
      const user = userEvent.setup();
      renderModal();

      await user.click(stepButton(TabsI18nKey.Roles));

      expect(stepButton(TabsI18nKey.Properties)).toHaveAttribute('aria-current', 'step');
    });
  });

  describe('Roles step', () => {
    test('Offers Next, disabled until a role is selected', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToRoles(user);

      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Create })).toBeNull();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeDisabled();

      await user.click(screen.getByRole('button', { name: 'select admin' }));

      expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeEnabled();
    });

    test('Back returns to Details with the entered values kept', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToRoles(user);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Back }));

      expect(screen.getByRole('textbox', { name: /entityfields.id/i })).toHaveValue('new-key');
    });
  });

  describe('Budget step', () => {
    test('Offers Create instead of Next', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);

      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Next })).toBeNull();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeInTheDocument();
    });

    test('Create is available without a budget when the spending mode is off', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);

      expect(limitSpendingSwitch()).not.toBeChecked();
      expect(screen.queryByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) })).toBeNull();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeEnabled();

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

      expect(createKey).toHaveBeenCalledWith(expect.objectContaining({ name: 'new-key' }), undefined);
    });

    test('Offers only the policy fields of a key once spending is limited', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);

      await user.click(limitSpendingSwitch());

      expect(costObjectField()).toBeInTheDocument();
      expect(amountField()).toBeInTheDocument();
      expect(screen.getByRole('checkbox', { name: new RegExp(KeysI18nKey.PerModelLabel) })).toBeInTheDocument();
      [
        PolicyAssignmentsI18nKey.Subject,
        PolicyAssignmentsI18nKey.Source,
        PolicyAssignmentsI18nKey.Ticket,
        PolicyAssignmentsI18nKey.ExpiresAt,
        EntityFieldsI18nKey.description,
      ].forEach((key) => expect(screen.queryByText(key)).toBeNull());
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
    });

    test.each([SpendingLimitMode.Shadow, SpendingLimitMode.Enforce])(
      'Locks the switch on and holds Create back until the policy is filled when the spending mode is %s',
      async (mode) => {
        vi.mocked(getKeyBudgetOptions).mockResolvedValue({ mode });
        const user = userEvent.setup();
        renderModal();
        await goToBudget(user);

        expect(limitSpendingSwitch()).toBeChecked();
        expect(limitSpendingSwitch()).toBeDisabled();
        expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();

        await fillBudget(user);

        expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeEnabled();
      },
    );

    test('Holds Create back for a cost object that is not one path element', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);

      await fillBudget(user, 'a/b');

      expect(screen.getByText(PolicyAssignmentsI18nKey.InvalidPathElement)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
    });

    test('Create calls createKey with the details, roles, generated key and the policy to create', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);
      await fillBudget(user);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

      expect(createKey).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'new-key', project: 'my-project', roles: ['admin'], key: GENERATED_KEY }),
        expect.objectContaining({
          costObject: 'IMF',
          limits: [{ window: LimitWindow.Month, amount: 10 }],
          deployments: { mode: DeploymentsMode.All, names: [] },
          sharing: { isPerSubject: true, isPerObject: false },
        }),
      );
    });

    test('Writes per model into the policy when it is ticked', async () => {
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);
      await fillBudget(user);

      await user.click(screen.getByRole('checkbox', { name: new RegExp(KeysI18nKey.PerModelLabel) }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

      expect(createKey).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ sharing: { isPerSubject: true, isPerObject: true } }),
      );
    });

    test('Stays on the Budget step with the values kept and shows the error when createKey fails', async () => {
      vi.mocked(createKey).mockResolvedValue({
        success: false,
        errorHeader: 'Policy already exists',
        errorMessage: 'A policy IMF/new-key-key already exists',
      });
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);
      await fillBudget(user);

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

      await vi.waitFor(() =>
        expect(notificationMock.showNotification).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Policy already exists',
            description: 'A policy IMF/new-key-key already exists',
          }),
        ),
      );
      expect(screen.queryByText(GENERATED_KEY)).toBeNull();
      expect(stepButton(TabsI18nKey.Budget)).toHaveAttribute('aria-current', 'step');
      expect(costObjectField()).toHaveValue('IMF');
      expect(amountField()).toHaveValue(10);
    });

    test('Holds Create and the control back until the budget options have loaded', async () => {
      let resolveOptions: (options: Awaited<ReturnType<typeof getKeyBudgetOptions>>) => void = () => undefined;
      vi.mocked(getKeyBudgetOptions).mockReturnValue(new Promise((resolve) => (resolveOptions = resolve)));
      const user = userEvent.setup();
      renderModal();
      await goToRoles(user);
      await user.click(screen.getByRole('button', { name: 'select admin' }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));

      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
      expect(screen.queryByRole('switch', { name: new RegExp(KeysI18nKey.LimitSpendingLabel) })).toBeNull();

      resolveOptions({ mode: SpendingLimitMode.Enforce });

      expect(await screen.findByRole('switch', { name: new RegExp(KeysI18nKey.LimitSpendingLabel) })).toBeTruthy();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeDisabled();
      await fillBudget(user);
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeEnabled();
    });

    test('Treats the budget as optional when the options cannot be read', async () => {
      vi.mocked(getKeyBudgetOptions).mockRejectedValue(new Error('down'));
      const user = userEvent.setup();
      renderModal();
      await goToBudget(user);

      expect(limitSpendingSwitch()).toBeEnabled();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Create })).toBeEnabled();
    });
  });

  describe('Key step', () => {
    const renderReveal = async () => {
      const user = userEvent.setup();
      const result = renderModal();
      await goToBudget(user);
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));
      await screen.findByText(GENERATED_KEY);
      return { user, ...result };
    };

    test('Shows the generated key on the current Key step', async () => {
      await renderReveal();

      expect(stepButton(KeysI18nKey.KeyValueRevealTitle)).toHaveAttribute('aria-current', 'step');
      expect(screen.getByText(GENERATED_KEY)).toBeInTheDocument();
    });

    test('Locks the earlier steps and offers only Close', async () => {
      await renderReveal();

      expect(stepButton(TabsI18nKey.Properties)).toBeDisabled();
      expect(stepButton(TabsI18nKey.Roles)).toBeDisabled();
      expect(stepButton(TabsI18nKey.Budget)).toBeDisabled();
      expect(screen.getAllByRole('button', { name: ButtonsI18nKey.Close })).toHaveLength(1);
      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Cancel })).toBeNull();
      expect(screen.queryByRole('button', { name: ButtonsI18nKey.Back })).toBeNull();
    });

    test('Close closes the modal and navigates to the new key', async () => {
      const { user, onClose, mockPush } = await renderReveal();

      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Close }));

      expect(onClose).toHaveBeenCalledOnce();
      expect(mockPush).toHaveBeenCalledWith('/en/platform-keys/new-key');
    });
  });
});
