import { appContextMock } from '@/test-mocks/app-context';
import { notificationMock } from '@/test-mocks/notification';
import { saveValidationMock } from '@/test-mocks/save-validation';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ButtonsI18nKey } from '@/src/constants/i18n';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { ValidationActionType } from '@/src/context/SaveValidationContext';
import { KeyBudgetOptions } from '@/src/models/dial/key-budget';
import { DialKeyResource } from '@/src/models/dial/resource';
import { navigationMock } from '@/test-mocks/navigation';
import KeyAssetView from '../View';

vi.mock('@/src/app/[lang]/platform-keys/actions', () => ({
  updateKey: vi.fn(async () => ({ success: true })),
  removeKey: vi.fn(async () => ({ success: true })),
  rotateKey: vi.fn(async () => ({ success: true })),
}));

vi.mock('@/src/hooks/use-protected-request', () => ({
  useProtectedRequest: () =>
    vi.fn(async (fn: (...args: unknown[]) => Promise<unknown>, ...args: unknown[]) => fn(...args)),
}));

vi.mock('@/src/components/EntityHeaderControls/SimpleHeader', () => ({
  default: ({
    children,
    onSave,
    onDiscard,
  }: {
    children?: React.ReactNode;
    onSave: () => void;
    onDiscard: () => void;
  }) => (
    <div>
      {children}
      <button onClick={onSave}>Save</button>
      <button onClick={onDiscard}>Discard</button>
    </div>
  ),
}));

vi.mock('../TabsContent', () => ({
  default: ({
    selectedKey,
    shouldCopyCounters,
    onChange,
    onChangeShouldCopyCounters,
  }: {
    selectedKey: DialKeyResource;
    shouldCopyCounters: boolean;
    onChange: (key: DialKeyResource) => void;
    onChangeShouldCopyCounters: (shouldCopy: boolean) => void;
  }) => (
    <div>
      TabsContent
      <button onClick={() => onChange({ ...selectedKey, budget: { policy: 'IMF/apps', costObject: 'IMF' } })}>
        Bind
      </button>
      <button onClick={() => onChangeShouldCopyCounters(true)}>Keep spend</button>
      <span>{shouldCopyCounters ? 'copy-on' : 'copy-off'}</span>
    </div>
  ),
}));

vi.mock('../KeyRotateModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div>KeyRotateModal</div> : null),
}));

vi.mock('@/src/components/EntityTabs/JsonEditor/JsonEditor', () => ({
  default: () => <div>JsonEditor</div>,
}));

const baseKey: DialKeyResource = {
  name: 'my-key',
  path: 'my-key',
  folderId: '',
} as unknown as DialKeyResource;

const OFF_OPTIONS: KeyBudgetOptions = { mode: SpendingLimitMode.Off, assignments: [] };

const renderView = (key: Partial<DialKeyResource> = {}, budgetOptions: KeyBudgetOptions = OFF_OPTIONS) =>
  render(<KeyAssetView etag='"etag"' originalKey={{ ...baseKey, ...key }} roles={[]} budgetOptions={budgetOptions} />);

const budgetValidity = (isValid: boolean) => ({
  type: ValidationActionType.SetField,
  field: 'budget',
  isValid,
});

describe('KeyAssetView', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
    navigationMock.setPathname('/assets-keys');
  });

  test('Renders the TabsContent by default', () => {
    renderView();

    expect(screen.getByText('TabsContent')).toBeInTheDocument();
  });

  test('Renders the Rotate button for a write admin', () => {
    renderView();

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Rotate })).toBeInTheDocument();
  });

  test('Opens the KeyRotateModal when Rotate is clicked', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Rotate }));

    expect(screen.getByText('KeyRotateModal')).toBeInTheDocument();
  });

  test('Does not render the Rotate button for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });

    renderView();

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Rotate })).not.toBeInTheDocument();
  });

  test('Calls updateKey when Save is clicked', async () => {
    const user = userEvent.setup();
    const { updateKey } = vi.mocked(await import('@/src/app/[lang]/platform-keys/actions'));
    renderView();

    await user.click(screen.getByText('Save'));

    expect(updateKey).toHaveBeenCalledWith(expect.objectContaining({ name: 'my-key' }), '"etag"', {
      shouldCopyCounters: false,
    });
  });

  test('Saves a rebind with the keep-spend flag, then clears the flag', async () => {
    const user = userEvent.setup();
    const { updateKey } = vi.mocked(await import('@/src/app/[lang]/platform-keys/actions'));
    renderView();

    await user.click(screen.getByText('Bind'));
    await user.click(screen.getByText('Keep spend'));
    expect(screen.getByText('copy-on')).toBeInTheDocument();
    await user.click(screen.getByText('Save'));

    expect(updateKey).toHaveBeenCalledWith(
      expect.objectContaining({ budget: { policy: 'IMF/apps', costObject: 'IMF' } }),
      '"etag"',
      { shouldCopyCounters: true },
    );
    expect(await screen.findByText('copy-off')).toBeInTheDocument();
  });

  test('Keeps the flag and the unsaved budget, and shows the error, when Core refuses the save', async () => {
    const user = userEvent.setup();
    const { updateKey } = vi.mocked(await import('@/src/app/[lang]/platform-keys/actions'));
    updateKey.mockResolvedValueOnce({
      success: false,
      errorHeader: 'Bad Request',
      errorMessage: 'a budget kept per object cannot copy counters',
    });
    renderView();

    await user.click(screen.getByText('Bind'));
    await user.click(screen.getByText('Keep spend'));
    await user.click(screen.getByText('Save'));

    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Bad Request', description: 'a budget kept per object cannot copy counters' }),
      ),
    );
    expect(screen.getByText('copy-on')).toBeInTheDocument();
  });

  test('Discard clears the keep-spend flag', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByText('Keep spend'));
    await user.click(screen.getByText('Discard'));

    expect(screen.getByText('copy-off')).toBeInTheDocument();
  });

  describe('budget validity', () => {
    const enforce: KeyBudgetOptions = { mode: SpendingLimitMode.Enforce, assignments: [] };

    test('is invalid for an unbound key when the spending mode requires a budget', () => {
      renderView({}, enforce);

      expect(saveValidationMock.dispatch).toHaveBeenCalledWith(budgetValidity(false));
    });

    test('becomes valid once a budget is chosen', async () => {
      const user = userEvent.setup();
      renderView({}, enforce);

      await user.click(screen.getByText('Bind'));

      expect(saveValidationMock.dispatch).toHaveBeenLastCalledWith(budgetValidity(true));
    });

    test('is valid for a bound key in enforce', () => {
      renderView({ budget: { policy: 'IMF/apps', costObject: 'IMF' } }, enforce);

      expect(saveValidationMock.dispatch).toHaveBeenCalledWith(budgetValidity(true));
    });

    test('is valid for an unbound key when the spending mode is off', () => {
      renderView();

      expect(saveValidationMock.dispatch).toHaveBeenCalledWith(budgetValidity(true));
    });
  });
});
