import { appContextMock } from '@/test-mocks/app-context';
import { notificationMock } from '@/test-mocks/notification';
import { saveValidationMock } from '@/test-mocks/save-validation';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { ButtonsI18nKey, PolicyJsonI18nKey } from '@/src/constants/i18n';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { ValidationActionType } from '@/src/context/SaveValidationContext';
import { KeyBudgetOptions, KeyPolicy, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialKeyResource, KeyBudget } from '@/src/models/dial/resource';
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
    isChanged,
    onSave,
    onDiscard,
    jsonConfiguration,
  }: {
    children?: React.ReactNode;
    isChanged: boolean;
    onSave: () => void;
    onDiscard: () => void;
    jsonConfiguration?: { onToggleEditor?: () => void };
  }) => (
    <div>
      {children}
      <button onClick={jsonConfiguration?.onToggleEditor}>Toggle JSON</button>
      <span>{isChanged ? 'changed' : 'unchanged'}</span>
      <button onClick={onSave}>Save</button>
      <button onClick={onDiscard}>Discard</button>
    </div>
  ),
}));

const DRAFT: KeyPolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 10 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};
const EDITED: KeyPolicyDraft = { ...DRAFT, limits: [{ window: LimitWindow.Month, amount: 20 }] };
const PER_MODEL: KeyPolicyDraft = { ...DRAFT, sharing: { isPerSubject: true, isPerObject: true } };
const INVALID: KeyPolicyDraft = { ...DRAFT, limits: [{ window: LimitWindow.Month }] };

vi.mock('../TabsContent', () => ({
  default: ({
    selectedKey,
    policy,
    shouldCopyCounters,
    onChange,
    onChangePolicy,
    onChangeShouldCopyCounters,
  }: {
    selectedKey: DialKeyResource;
    policy?: KeyPolicyDraft;
    shouldCopyCounters: boolean;
    onChange: (key: DialKeyResource) => void;
    onChangePolicy: (policy?: KeyPolicyDraft) => void;
    onChangeShouldCopyCounters: (shouldCopy: boolean) => void;
  }) => (
    <div>
      TabsContent
      <button onClick={() => onChangePolicy(DRAFT)}>Limit spending</button>
      <button onClick={() => onChangePolicy(EDITED)}>Edit limit</button>
      <button onClick={() => onChangePolicy(PER_MODEL)}>Per model</button>
      <button onClick={() => onChangePolicy(INVALID)}>Break limit</button>
      <button onClick={() => onChangePolicy(undefined)}>Switch off</button>
      <button onClick={() => onChange({ ...selectedKey, project: 'edited' })}>Edit project</button>
      <button onClick={() => onChange({ ...selectedKey, owner: 'Operations' })}>Edit owner</button>
      <button onClick={() => onChange({ ...selectedKey, owner: undefined })}>Clear owner</button>
      <button onClick={() => onChange({ ...selectedKey, budget: { policy: 'IMF/typed', costObject: 'IMF' } })}>
        Type budget
      </button>
      <button onClick={() => onChangeShouldCopyCounters(true)}>Keep spend</button>
      <span>{shouldCopyCounters ? 'copy-on' : 'copy-off'}</span>
      <span>{policy ? `policy-${policy.limits[0].amount}` : 'policy-off'}</span>
    </div>
  ),
}));

vi.mock('../KeyRotateModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div>KeyRotateModal</div> : null),
}));

vi.mock('@/src/components/EntityTabs/JsonEditor/JsonEditor', () => ({
  default: ({ text, onChangeText }: { text?: string; onChangeText?: (text: string) => void }) => (
    <textarea aria-label="JsonEditor" value={text} onChange={(event) => onChangeText?.(event.target.value)} />
  ),
}));

const baseKey: DialKeyResource = {
  name: 'my-key',
  path: 'my-key',
  folderId: '',
} as unknown as DialKeyResource;

const BUDGET: KeyBudget = { policy: 'IMF/my-key-key', costObject: 'IMF' };
const STORED: KeyPolicy = { draft: DRAFT, etag: 'policy-etag' };

const OFF_OPTIONS: KeyBudgetOptions = { mode: SpendingLimitMode.Off };

const renderView = (
  key: Partial<DialKeyResource> = {},
  budgetOptions: KeyBudgetOptions = OFF_OPTIONS,
  originalPolicy?: KeyPolicy | null,
) =>
  render(
    <KeyAssetView
      etag='"etag"'
      originalKey={{ ...baseKey, ...key }}
      roles={[]}
      budgetOptions={budgetOptions}
      originalPolicy={originalPolicy}
    />,
  );

const renderBound = (budgetOptions: KeyBudgetOptions = OFF_OPTIONS) =>
  renderView({ budget: BUDGET }, budgetOptions, STORED);

const budgetValidity = (isValid: boolean) => ({
  type: ValidationActionType.SetField,
  field: 'budget',
  isValid,
});

const getJsonEditor = (title: PolicyJsonI18nKey) =>
  within(screen.getByRole('region', { name: title })).getByRole('textbox') as HTMLTextAreaElement;

const readJson = (title: PolicyJsonI18nKey) => JSON.parse(getJsonEditor(title).value);

const editJson = (title: PolicyJsonI18nKey, change: (record: Record<string, any>) => void) => {
  const record = readJson(title);
  change(record);
  fireEvent.change(getJsonEditor(title), { target: { value: JSON.stringify(record) } });
};

const loadUpdateKey = async () => vi.mocked(await import('@/src/app/[lang]/platform-keys/actions')).updateKey;

describe('KeyAssetView', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
    navigationMock.setPathname('/assets-keys');
  });

  test('Tracks a cleared owner, saves it, and restores it on discard', async () => {
    const user = userEvent.setup();
    const updateKey = await loadUpdateKey();
    renderView({ owner: 'Operations' });

    await user.click(screen.getByText('Clear owner'));
    expect(screen.getByText('changed')).toBeInTheDocument();
    await user.click(screen.getByText('Save'));
    expect(updateKey).toHaveBeenCalledWith(
      expect.objectContaining({ owner: undefined }),
      '"etag"',
      expect.objectContaining({ budget: expect.objectContaining({ isKeyChanged: true }) }),
    );
    await user.click(screen.getByText('Discard'));
    expect(screen.getByText('unchanged')).toBeInTheDocument();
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

  describe('Save', () => {
    test('Calls updateKey with how the budget moved when Save is clicked', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderView();

      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(expect.objectContaining({ name: 'my-key' }), '"etag"', {
        shouldCopyCounters: false,
        budget: { originalBudget: undefined, originalPolicy: undefined, draft: undefined, isKeyChanged: false },
      });
    });

    test('Sends an edited policy with the stored one and its ETag, leaving the key unchanged', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderBound();

      await user.click(screen.getByText('Edit limit'));
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(expect.objectContaining({ budget: BUDGET }), '"etag"', {
        shouldCopyCounters: false,
        budget: { originalBudget: BUDGET, originalPolicy: STORED, draft: EDITED, isKeyChanged: false },
      });
    });

    test('Says the key changed when something besides the budget was edited', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderBound();

      await user.click(screen.getByText('Edit project'));
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(
        expect.anything(),
        '"etag"',
        expect.objectContaining({ budget: expect.objectContaining({ draft: DRAFT, isKeyChanged: true }) }),
      );
    });

    test('Sends a new policy for a key that had no budget', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderView();

      await user.click(screen.getByText('Limit spending'));
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(
        expect.anything(),
        '"etag"',
        expect.objectContaining({ budget: expect.objectContaining({ originalBudget: undefined, draft: DRAFT }) }),
      );
    });

    test('Sends no policy when the budget is switched off', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderBound();

      await user.click(screen.getByText('Switch off'));
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(
        expect.anything(),
        '"etag"',
        expect.objectContaining({ budget: expect.objectContaining({ originalBudget: BUDGET, draft: undefined }) }),
      );
    });

    test('Starts from the defaults of the cost object when the policy could not be read, so nothing is rewritten', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderView({ budget: BUDGET }, OFF_OPTIONS, null);

      await user.click(screen.getByText('Save'));

      const [, , options] = updateKey.mock.calls[0];
      expect(options?.budget?.draft).toEqual(options?.budget?.originalPolicy?.draft);
      expect(options?.budget?.draft?.costObject).toBe('IMF');
    });

    test('Saves with the keep-spend flag, then clears the flag', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderBound();

      await user.click(screen.getByText('Keep spend'));
      expect(screen.getByText('copy-on')).toBeInTheDocument();
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(
        expect.anything(),
        '"etag"',
        expect.objectContaining({ shouldCopyCounters: true }),
      );
      expect(await screen.findByText('copy-off')).toBeInTheDocument();
    });

    test('Does not ask for the copy while spending is counted per model', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderBound();

      await user.click(screen.getByText('Keep spend'));
      await user.click(screen.getByText('Per model'));
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(
        expect.anything(),
        '"etag"',
        expect.objectContaining({ shouldCopyCounters: false }),
      );
    });

    test('Does not ask for the copy when the budget is switched off', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      renderBound();

      await user.click(screen.getByText('Keep spend'));
      await user.click(screen.getByText('Switch off'));
      await user.click(screen.getByText('Save'));

      expect(updateKey).toHaveBeenCalledWith(
        expect.anything(),
        '"etag"',
        expect.objectContaining({ shouldCopyCounters: false }),
      );
    });

    test('Keeps the flag and the unsaved policy, and shows the error, when Core refuses the save', async () => {
      const user = userEvent.setup();
      const updateKey = await loadUpdateKey();
      updateKey.mockResolvedValueOnce({
        success: false,
        errorHeader: 'Bad Request',
        errorMessage: 'a budget kept per object cannot copy counters',
      });
      renderBound();

      await user.click(screen.getByText('Edit limit'));
      await user.click(screen.getByText('Keep spend'));
      await user.click(screen.getByText('Save'));

      await vi.waitFor(() =>
        expect(notificationMock.showNotification).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Bad Request',
            description: 'a budget kept per object cannot copy counters',
          }),
        ),
      );
      expect(screen.getByText('copy-on')).toBeInTheDocument();
      expect(screen.getByText('policy-20')).toBeInTheDocument();
    });
  });

  describe('Discard', () => {
    test('Clears the keep-spend flag', async () => {
      const user = userEvent.setup();
      renderBound();

      await user.click(screen.getByText('Keep spend'));
      await user.click(screen.getByText('Discard'));

      expect(screen.getByText('copy-off')).toBeInTheDocument();
    });

    test('Brings back the stored policy', async () => {
      const user = userEvent.setup();
      renderBound();

      await user.click(screen.getByText('Edit limit'));
      expect(screen.getByText('policy-20')).toBeInTheDocument();
      await user.click(screen.getByText('Discard'));

      expect(screen.getByText('policy-10')).toBeInTheDocument();
    });
  });

  describe('changes', () => {
    test('are none while the policy is as stored', () => {
      renderBound();

      expect(screen.getByText('unchanged')).toBeInTheDocument();
    });

    test('include an edit of the policy alone', async () => {
      const user = userEvent.setup();
      renderBound();

      await user.click(screen.getByText('Edit limit'));

      expect(screen.getByText('changed')).toBeInTheDocument();
    });

    test('include switching the budget on or off', async () => {
      const user = userEvent.setup();
      renderBound();

      await user.click(screen.getByText('Switch off'));

      expect(screen.getByText('changed')).toBeInTheDocument();
    });
  });

  describe('budget validity', () => {
    const enforce: KeyBudgetOptions = { mode: SpendingLimitMode.Enforce };

    test('is invalid for an unbound key when the spending mode requires a budget', () => {
      renderView({}, enforce);

      expect(saveValidationMock.dispatch).toHaveBeenCalledWith(budgetValidity(false));
    });

    test('becomes valid once the policy is complete', async () => {
      const user = userEvent.setup();
      renderView({}, enforce);

      await user.click(screen.getByText('Limit spending'));

      expect(saveValidationMock.dispatch).toHaveBeenLastCalledWith(budgetValidity(true));
    });

    test('is invalid while the policy is incomplete', async () => {
      const user = userEvent.setup();
      renderView({}, OFF_OPTIONS);

      await user.click(screen.getByText('Break limit'));

      expect(saveValidationMock.dispatch).toHaveBeenLastCalledWith(budgetValidity(false));
    });

    test('is valid for a bound key in enforce', () => {
      renderBound(enforce);

      expect(saveValidationMock.dispatch).toHaveBeenCalledWith(budgetValidity(true));
    });

    test('is valid for an unbound key when the spending mode is off', () => {
      renderView();

      expect(saveValidationMock.dispatch).toHaveBeenCalledWith(budgetValidity(true));
    });
  });
});

describe('KeyAssetView — JSON editor with the policy editor on', () => {
  const KEY = PolicyJsonI18nKey.KeyTitle;
  const POLICY = PolicyJsonI18nKey.PolicyTitle;

  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
    appContextMock.setFeatureFlags({ policyJsonEditorEnabled: true });
    navigationMock.setPathname('/assets-keys');
  });

  const openJson = async () => {
    const user = userEvent.setup();
    await user.click(screen.getByText('Toggle JSON'));
    return user;
  };

  test('shows the key with its budget binding beside its policy', async () => {
    renderBound();
    await openJson();

    expect(readJson(KEY)).toEqual(expect.objectContaining({ name: 'my-key', budget: BUDGET }));
    expect(readJson(KEY)).not.toHaveProperty('policy');
    expect(readJson(POLICY)).toEqual(expect.objectContaining({ kind: 'budget', cost: { month: 10 } }));
  });

  test('shows only the key for a key without a budget', async () => {
    renderView();
    await openJson();

    expect(readJson(KEY)).not.toHaveProperty('budget');
    expect(screen.queryByRole('region', { name: POLICY })).toBeNull();
  });

  test('shows a budget edit made in the form', async () => {
    const user = userEvent.setup();
    renderBound();
    await user.click(screen.getByText('Edit limit'));
    await user.click(screen.getByText('Toggle JSON'));

    expect(readJson(POLICY).cost).toEqual({ month: 20 });
  });

  test('saves an edited policy as a policy-only change', async () => {
    const updateKey = await loadUpdateKey();
    renderBound();
    const user = await openJson();

    editJson(POLICY, (record) => (record.cost.month = 99));
    await user.click(screen.getByText('Save'));

    const options = vi.mocked(updateKey).mock.calls[0][2];
    expect(options?.budget?.draft?.limits).toEqual([{ window: LimitWindow.Month, amount: 99 }]);
    expect(options?.budget?.isKeyChanged).toBe(false);
  });

  test('saves an edited priority', async () => {
    const updateKey = await loadUpdateKey();
    renderBound();
    const user = await openJson();

    editJson(POLICY, (record) => (record.priority = 20));
    await user.click(screen.getByText('Save'));

    expect(vi.mocked(updateKey).mock.calls[0][2]?.budget?.draft?.priority).toBe(20);
  });

  test('saves an edited key field as a key change that leaves the policy alone', async () => {
    const updateKey = await loadUpdateKey();
    renderBound();
    const user = await openJson();

    editJson(KEY, (record) => (record.project = 'edited'));
    await user.click(screen.getByText('Save'));

    const [key, , options] = vi.mocked(updateKey).mock.calls[0];
    expect(key).toEqual(expect.objectContaining({ project: 'edited' }));
    expect(options?.budget?.isKeyChanged).toBe(true);
    expect(options?.budget?.draft).toEqual(DRAFT);
  });

  test('keeps a JSON edit when returning to the form', async () => {
    renderBound();
    const user = await openJson();

    editJson(POLICY, (record) => (record.cost.month = 99));
    await user.click(screen.getByText('Toggle JSON'));

    expect(screen.getByText('policy-99')).toBeTruthy();
  });

  test('moves the policy when the cost object is edited, leaving the other editor alone', async () => {
    const updateKey = await loadUpdateKey();
    renderBound();
    const user = await openJson();
    const policyText = getJsonEditor(POLICY).value;

    editJson(KEY, (record) => (record.budget.costObject = 'OTHER'));
    await user.click(screen.getByText('Save'));

    expect(getJsonEditor(POLICY).value).toBe(policyText);
    const [key, , options] = vi.mocked(updateKey).mock.calls[0];
    expect(key.budget).toEqual(BUDGET);
    expect(options?.budget).toEqual(
      expect.objectContaining({ originalBudget: BUDGET, draft: expect.objectContaining({ costObject: 'OTHER' }) }),
    );
  });

  test('sends a key value typed in the key editor', async () => {
    const updateKey = await loadUpdateKey();
    renderBound();
    const user = await openJson();

    editJson(KEY, (record) => (record.key = 'secret'));
    await user.click(screen.getByText('Save'));

    expect(vi.mocked(updateKey).mock.calls[0][0]).toEqual(expect.objectContaining({ key: 'secret' }));
  });

  test('blocks saving and says why when the policy is emptied', async () => {
    renderBound();
    await openJson();

    fireEvent.change(getJsonEditor(POLICY), { target: { value: 'null' } });

    expect(await screen.findByText(PolicyJsonI18nKey.MissingPolicy)).toBeTruthy();
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: ValidationActionType.SetField,
      field: 'policyJson',
      isValid: false,
    });
  });

  test('blocks saving and says why when the budget is dropped from the key', async () => {
    renderBound();
    await openJson();

    editJson(KEY, (record) => delete record.budget);

    expect(await screen.findByText(PolicyJsonI18nKey.MissingBudget)).toBeTruthy();
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: ValidationActionType.SetField,
      field: 'keyJson',
      isValid: false,
    });
  });

  test('does not add a budget to a key without one', async () => {
    renderView();
    await openJson();

    editJson(KEY, (record) => (record.budget = { costObject: 'IMF' }));

    expect(await screen.findByText(PolicyJsonI18nKey.BudgetNotAddable)).toBeTruthy();
  });

  test('restores both editors on discard', async () => {
    renderBound();
    const user = await openJson();

    editJson(POLICY, (record) => (record.cost.month = 99));
    editJson(KEY, (record) => (record.roles = ['x']));
    await user.click(screen.getByText('Discard'));

    expect(readJson(POLICY).cost).toEqual({ month: 10 });
    expect(readJson(KEY)).not.toHaveProperty('roles');
  });
});

describe('KeyAssetView — JSON editor with the policy editor off', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
    appContextMock.setFeatureFlags({ policyJsonEditorEnabled: false });
    navigationMock.setPathname('/assets-keys');
  });

  test('shows the key alone in one editor', async () => {
    const user = userEvent.setup();
    renderBound();

    await user.click(screen.getByText('Toggle JSON'));

    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.queryByRole('region', { name: PolicyJsonI18nKey.PolicyTitle })).toBeNull();
  });

  test('writes the key as it stands when the budget was typed into the JSON editor', async () => {
    const user = userEvent.setup();
    const updateKey = await loadUpdateKey();
    renderBound();

    await user.click(screen.getByText('Type budget'));
    await user.click(screen.getByText('Save'));

    expect(updateKey).toHaveBeenCalledWith(
      expect.objectContaining({ budget: { policy: 'IMF/typed', costObject: 'IMF' } }),
      '"etag"',
      { shouldCopyCounters: false, budget: undefined },
    );
  });
});
