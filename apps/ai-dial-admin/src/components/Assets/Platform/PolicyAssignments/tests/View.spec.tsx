import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updatePolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentAssetView from '@/src/components/Assets/Platform/PolicyAssignments/View';
import { PolicyKind } from '@/src/models/dial/policy';
import { PolicyJsonI18nKey } from '@/src/constants/i18n';
import { ValidationActionType } from '@/src/context/SaveValidationContext';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { appContextMock } from '@/test-mocks/app-context';
import { saveValidationMock } from '@/test-mocks/save-validation';
import { ENTITY } from './entity';

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions');

vi.mock('@/src/components/EntityHeaderControls/SimpleHeader', () => ({
  default: ({
    onSave,
    onDiscard,
    isChanged,
    jsonConfiguration,
  }: {
    onSave: () => void;
    onDiscard: () => void;
    isChanged: boolean;
    jsonConfiguration?: { onToggleEditor?: () => void };
  }) => (
    <>
      <button type="button" onClick={onSave}>
        save
      </button>
      <button type="button" onClick={onDiscard}>
        discard
      </button>
      {jsonConfiguration && (
        <button type="button" onClick={jsonConfiguration.onToggleEditor}>
          toggle-json
        </button>
      )}
      <span>changed:{String(isChanged)}</span>
    </>
  ),
}));

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/TabsContent', () => ({
  default: ({
    entity,
    loadedSharing,
    onChange,
  }: {
    entity: PolicyAssignmentEntity;
    loadedSharing?: PolicyAssignmentEntity['sharing'];
    onChange: (entity: PolicyAssignmentEntity) => void;
  }) => (
    <>
      <button type="button" onClick={() => onChange({ ...entity, costObject: 'team-b' })}>
        move-to-team-b
      </button>
      <button
        type="button"
        onClick={() => onChange({ ...entity, sharing: { isPerSubject: false, isPerObject: false } })}
      >
        make-pool
      </button>
      <button type="button" onClick={() => onChange({ ...entity, ticket: 'T-9' })}>
        edit-ticket
      </button>
      <span>loaded-per-subject:{String(loadedSharing?.isPerSubject)}</span>
    </>
  ),
}));

vi.mock('@/src/components/EntityTabs/JsonEditor/JsonEditor', () => ({
  default: ({
    text,
    readonly,
    onChangeText,
  }: {
    text?: string;
    readonly?: boolean;
    onChangeText?: (text: string) => void;
  }) => (
    <textarea
      aria-label="JsonEditor"
      value={text}
      readOnly={readonly}
      onChange={(event) => onChangeText?.(event.target.value)}
    />
  ),
}));

const ETAGS = { policy: 'p-1', assignment: 'a-1' };

describe('PolicyAssignmentAssetView', () => {
  beforeEach(() => {
    vi.mocked(updatePolicyAssignment).mockResolvedValue({ success: true });
  });

  test('starts unchanged', () => {
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    expect(screen.getByText('changed:false')).toBeTruthy();
  });

  test('marks the page changed after an edit', async () => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    await user.click(screen.getByRole('button', { name: 'move-to-team-b' }));

    expect(await screen.findByText('changed:true')).toBeTruthy();
  });

  test('marks the page changed after a sharing-only edit and saves it', async () => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    await user.click(screen.getByRole('button', { name: 'make-pool' }));
    expect(await screen.findByText('changed:true')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(updatePolicyAssignment).toHaveBeenCalledOnce());
    expect(updatePolicyAssignment).toHaveBeenCalledWith(
      ENTITY,
      { ...ENTITY, sharing: { isPerSubject: false, isPerObject: false } },
      ETAGS,
    );
  });

  test('hands the stored sharing to the content, so an edit does not move the comparison', async () => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    await user.click(screen.getByRole('button', { name: 'make-pool' }));

    expect(await screen.findByText('loaded-per-subject:true')).toBeTruthy();
  });

  test('sends the original, the edit and the loaded etags on save, then follows a moved cost object', async () => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    await user.click(screen.getByRole('button', { name: 'move-to-team-b' }));
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalledOnce());
    expect(updatePolicyAssignment).toHaveBeenCalledWith(ENTITY, { ...ENTITY, costObject: 'team-b' }, ETAGS);
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
  });

  test('refreshes in place when the cost object did not change', async () => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={{ ...ENTITY, costObject: 'team-b' }} />);

    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });

  test('stays on the page and reports one error when Core refuses the save', async () => {
    vi.mocked(updatePolicyAssignment).mockResolvedValue({
      success: false,
      errorHeader: 'Unprocessable',
      errorMessage: 'Budget has the same priority',
    });
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(navigationMock.router.refresh).not.toHaveBeenCalled();
    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });

  test('saves an unrelated edit of an attached cap with its attachment untouched', async () => {
    const cap: PolicyAssignmentEntity = { ...ENTITY, name: 'opus-cap', kind: PolicyKind.CAP, attachedTo: 'grant-1' };
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={cap} />);

    await user.click(screen.getByRole('button', { name: 'edit-ticket' }));
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(updatePolicyAssignment).toHaveBeenCalledOnce());
    expect(updatePolicyAssignment).toHaveBeenCalledWith(cap, { ...cap, ticket: 'T-9' }, ETAGS);
  });

  test('moves a standalone cap to another cost object like a budget', async () => {
    const cap: PolicyAssignmentEntity = { ...ENTITY, name: 'ceiling', kind: PolicyKind.CAP };
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={cap} />);

    await user.click(screen.getByRole('button', { name: 'move-to-team-b' }));
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalledOnce());
    expect(updatePolicyAssignment).toHaveBeenCalledWith(cap, { ...cap, costObject: 'team-b' }, ETAGS);
  });
});

describe('PolicyAssignmentAssetView — JSON editor', () => {
  const ASSIGNMENT = PolicyJsonI18nKey.AssignmentTitle;
  const POLICY = PolicyJsonI18nKey.PolicyTitle;
  const getJsonEditor = (title: PolicyJsonI18nKey) =>
    within(screen.getByRole('region', { name: title })).getByRole('textbox') as HTMLTextAreaElement;
  const readJson = (title: PolicyJsonI18nKey) => JSON.parse(getJsonEditor(title).value);
  const editJson = (title: PolicyJsonI18nKey, change: (record: Record<string, any>) => void) => {
    const record = readJson(title);
    change(record);
    fireEvent.change(getJsonEditor(title), { target: { value: JSON.stringify(record) } });
  };
  const renderJson = async (originalEntity: PolicyAssignmentEntity = ENTITY) => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={originalEntity} />);
    await user.click(screen.getByRole('button', { name: 'toggle-json' }));
    return user;
  };

  beforeEach(() => {
    appContextMock.setFeatureFlags({ policyJsonEditorEnabled: true });
    vi.mocked(updatePolicyAssignment).mockResolvedValue({ success: true });
  });

  test('shows the assignment record beside the policy record', async () => {
    await renderJson();

    expect(readJson(ASSIGNMENT)).toEqual(expect.objectContaining({ policy: 'team-a/grant-1', costObject: 'team-a' }));
    expect(readJson(POLICY)).toEqual(expect.objectContaining({ kind: 'budget', cost: { month: 100 } }));
  });

  test('shows an edit made in the form', async () => {
    const user = userEvent.setup();
    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);
    await user.click(screen.getByRole('button', { name: 'make-pool' }));
    await user.click(screen.getByRole('button', { name: 'toggle-json' }));

    expect(readJson(POLICY).per).toEqual([]);
  });

  test('saves an edit of each record through the same update', async () => {
    const user = await renderJson();

    editJson(ASSIGNMENT, (record) => (record.description = 'for the team'));
    editJson(POLICY, (record) => {
      record.cost.month = 50;
      record.priority = 20;
    });
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(updatePolicyAssignment).toHaveBeenCalledOnce());
    expect(updatePolicyAssignment).toHaveBeenCalledWith(
      ENTITY,
      expect.objectContaining({
        description: 'for the team',
        limits: [{ window: 'month', amount: 50 }],
        priority: 20,
      }),
      ETAGS,
    );
  });

  test('marks the page changed after a priority-only edit', async () => {
    await renderJson();

    editJson(POLICY, (record) => (record.priority = 20));

    expect(await screen.findByText('changed:true')).toBeTruthy();
  });

  test('leaves the policy editor alone when the cost object is edited', async () => {
    await renderJson();
    const policyText = getJsonEditor(POLICY).value;

    editJson(ASSIGNMENT, (record) => (record.costObject = 'team-b'));

    expect(await screen.findByText('changed:true')).toBeTruthy();
    expect(getJsonEditor(POLICY).value).toBe(policyText);
  });

  test('keeps a JSON edit when returning to the form', async () => {
    const user = await renderJson();

    editJson(ASSIGNMENT, (record) => (record.costObject = 'team-b'));
    await user.click(screen.getByRole('button', { name: 'toggle-json' }));

    expect(await screen.findByRole('button', { name: 'move-to-team-b' })).toBeTruthy();
    expect(screen.getByText('changed:true')).toBeTruthy();
  });

  test('restores both editors on discard', async () => {
    const user = await renderJson();

    editJson(POLICY, (record) => (record.cost.month = 50));
    editJson(ASSIGNMENT, (record) => (record.description = 'x'));
    await user.click(screen.getByRole('button', { name: 'discard' }));

    expect(readJson(POLICY).cost).toEqual({ month: 100 });
    expect(readJson(ASSIGNMENT)).not.toHaveProperty('description');
  });

  test('blocks saving and says why when the policy is emptied', async () => {
    await renderJson();

    fireEvent.change(getJsonEditor(POLICY), { target: { value: 'null' } });

    expect(await screen.findByText(PolicyJsonI18nKey.MissingPolicy)).toBeTruthy();
    expect(saveValidationMock.dispatch).toHaveBeenCalledWith({
      type: ValidationActionType.SetField,
      field: 'policyJson',
      isValid: false,
    });
  });

  test('keeps the policy editor read-only for a shared policy and still saves the assignment', async () => {
    const shared = { ...ENTITY, isPolicyShared: true };
    const user = await renderJson(shared);

    expect(getJsonEditor(POLICY).readOnly).toBe(true);
    editJson(ASSIGNMENT, (record) => (record.ticket = 'T-2'));
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(updatePolicyAssignment).toHaveBeenCalledOnce());
    expect(vi.mocked(updatePolicyAssignment).mock.calls[0][1]).toEqual({ ...shared, ticket: 'T-2' });
  });
});

describe('PolicyAssignmentAssetView — JSON editor off', () => {
  test('offers no JSON editor toggle', () => {
    appContextMock.setFeatureFlags({ policyJsonEditorEnabled: false });

    render(<PolicyAssignmentAssetView etags={ETAGS} originalEntity={ENTITY} />);

    expect(screen.queryByRole('button', { name: 'toggle-json' })).toBeNull();
  });
});
