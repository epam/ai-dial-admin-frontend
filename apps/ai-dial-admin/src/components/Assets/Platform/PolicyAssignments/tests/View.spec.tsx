import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updatePolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentAssetView from '@/src/components/Assets/Platform/PolicyAssignments/View';
import { PolicyKind } from '@/src/models/dial/policy';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { ENTITY } from './entity';

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions');

vi.mock('@/src/components/EntityHeaderControls/SimpleHeader', () => ({
  default: ({ onSave, isChanged }: { onSave: () => void; isChanged: boolean }) => (
    <>
      <button type="button" onClick={onSave}>
        save
      </button>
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
