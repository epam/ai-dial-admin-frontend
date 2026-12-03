import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updatePolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyAssignmentAssetView from '@/src/components/Assets/Platform/PolicyAssignments/View';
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
    onChange,
  }: {
    entity: PolicyAssignmentEntity;
    onChange: (entity: PolicyAssignmentEntity) => void;
  }) => (
    <button type="button" onClick={() => onChange({ ...entity, costObject: 'team-b' })}>
      move-to-team-b
    </button>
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
});
