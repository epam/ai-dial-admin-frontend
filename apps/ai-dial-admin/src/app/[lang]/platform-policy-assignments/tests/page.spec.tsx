import { beforeEach, describe, expect, test, vi } from 'vitest';

import DetailPage from '@/src/app/[lang]/platform-policy-assignments/[id]/page';
import { getPolicyAssignment } from '@/src/app/[lang]/platform-policy-assignments/actions';
import ListPage from '@/src/app/[lang]/platform-policy-assignments/page';
import PolicyAssignmentAssetView from '@/src/components/Assets/Platform/PolicyAssignments/View';

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions', () => ({ getPolicyAssignment: vi.fn() }));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/List', () => ({ default: vi.fn() }));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/View', () => ({ default: vi.fn() }));
vi.mock('@/src/server/logger', () => ({ errorObjLog: vi.fn() }));

const renderDetail = (id = 'team-a%2Fgrant-1') => DetailPage({ params: Promise.resolve({ id }) });

describe('platform-policy-assignments pages', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('the list renders', async () => {
    expect(await ListPage()).toBeTruthy();
  });

  test('reads the decoded assignment path and passes the entity and both etags to the view', async () => {
    vi.mocked(getPolicyAssignment).mockResolvedValue({
      success: true,
      response: { entity: { name: 'grant-1' }, etags: { assignment: 'e1', policy: 'e2' } },
    } as never);

    const page = (await renderDetail()) as { props: { children: { type: unknown; props: Record<string, unknown> } } };

    expect(getPolicyAssignment).toHaveBeenCalledWith('team-a/grant-1', expect.any(String));
    expect(page.props.children.type).toBe(PolicyAssignmentAssetView);
    expect(page.props.children.props).toMatchObject({
      etags: { assignment: 'e1', policy: 'e2' },
      originalEntity: { name: 'grant-1' },
    });
  });

  test('answers not-found when the assignment does not exist', async () => {
    vi.mocked(getPolicyAssignment).mockResolvedValue({ success: true, response: undefined } as never);

    await expect(renderDetail()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  test('answers not-found when Core refuses the read', async () => {
    vi.mocked(getPolicyAssignment).mockResolvedValue({ success: false, status: 404 } as never);

    await expect(renderDetail()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  test('answers not-found when reading the assignment throws', async () => {
    vi.mocked(getPolicyAssignment).mockRejectedValue(new Error('boom'));

    await expect(renderDetail()).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
