import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  addOrgUnitAssignment,
  getOrgUnitAssignments,
  getOrgUnitRoles,
  removeOrgUnitAssignment,
} from '@/src/app/[lang]/folders-storage/actions';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { RolesCardStatus } from '@/src/components/FoldersStorage/models';
import { OrgUnitSubject, OrgUnitSubjectFunction } from '@/src/models/dial/org-unit';
import { useUnitRolesDraft } from '@/src/components/FoldersStorage/use-unit-roles-draft';

vi.mock('@/src/app/[lang]/folders-storage/actions', () => ({
  getOrgUnitRoles: vi.fn(),
  getOrgUnitAssignments: vi.fn(),
  addOrgUnitAssignment: vi.fn(),
  removeOrgUnitAssignment: vi.fn(),
}));

const UNIT = 'public/Acme';

const person = (email: string): OrgUnitSubject => ({
  type: 'claimsPredicate',
  source: 'email',
  function: OrgUnitSubjectFunction.EQUAL,
  targets: [email],
});

const EVERYONE: OrgUnitSubject = { type: 'claimsPredicate', source: 'sub', function: OrgUnitSubjectFunction.TRUE };

const stored = [
  { id: 'a1', roleName: 'editor', subject: person('carol@acme.com') },
  { id: 'a2', roleName: 'viewer', subject: person('dave@acme.com') },
];

const specified = (...emails: string[]) => ({
  mode: SubjectMode.Specified,
  tags: emails.map((value) => ({ source: 'email', value })),
});

const NOBODY = { mode: SubjectMode.Nobody, tags: [] };

const mockLoad = (assignments = stored) => {
  vi.mocked(getOrgUnitRoles).mockResolvedValue({
    success: true,
    response: { items: [{ name: 'editor' }, { name: 'viewer' }] },
  });
  vi.mocked(getOrgUnitAssignments).mockResolvedValue({ success: true, response: { items: assignments } });
};

const renderDraft = async () => {
  const hook = renderHook(() => useUnitRolesDraft(UNIT));
  await waitFor(() => expect(hook.result.current.status).toBe(RolesCardStatus.READY));
  return hook;
};

const save = async (hook: Awaited<ReturnType<typeof renderDraft>>) => {
  let outcome;
  await act(async () => {
    outcome = await hook.result.current.save();
  });
  return outcome;
};

describe('useUnitRolesDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLoad();
    vi.mocked(addOrgUnitAssignment).mockResolvedValue({ success: true });
    vi.mocked(removeOrgUnitAssignment).mockResolvedValue({ success: true });
  });

  test('loads roles and a subject per role from the stored assignments', async () => {
    const { result } = await renderDraft();

    expect(getOrgUnitRoles).toHaveBeenCalledWith(UNIT);
    expect(result.current.roles.map((role) => role.name)).toEqual(['editor', 'viewer']);
    expect(result.current.subjects).toEqual({
      editor: specified('carol@acme.com'),
      viewer: specified('dave@acme.com'),
    });
    expect(result.current.isChanged).toBe(false);
  });

  test('hides the card state on 403', async () => {
    vi.mocked(getOrgUnitAssignments).mockResolvedValue({ success: false, status: 403 });
    const { result } = renderHook(() => useUnitRolesDraft(UNIT));

    await waitFor(() => expect(result.current.status).toBe(RolesCardStatus.FORBIDDEN));
  });

  test('reports an error state for other failures', async () => {
    vi.mocked(getOrgUnitRoles).mockResolvedValue({ success: false, status: 500 });
    const { result } = renderHook(() => useUnitRolesDraft(UNIT));

    await waitFor(() => expect(result.current.status).toBe(RolesCardStatus.ERROR));
  });

  test('changing a role only changes the draft', async () => {
    const { result } = await renderDraft();

    act(() => result.current.changeSubject('editor', specified('carol@acme.com', 'new@acme.com')));

    expect(result.current.isChanged).toBe(true);
    expect(addOrgUnitAssignment).not.toHaveBeenCalled();
  });

  test('re-entering the stored values is not a change, and discard restores the stored subjects', async () => {
    const { result } = await renderDraft();

    act(() => result.current.changeSubject('editor', specified('carol@acme.com')));
    expect(result.current.isChanged).toBe(false);

    act(() => result.current.changeSubject('editor', NOBODY));
    expect(result.current.isChanged).toBe(true);

    act(() => result.current.discard());
    expect(result.current.subjects.editor).toEqual(specified('carol@acme.com'));
    expect(result.current.isChanged).toBe(false);
  });

  test('a role switched to Specified with nothing added stays Specified and is not a change', async () => {
    mockLoad([]);
    const { result } = await renderDraft();

    act(() => result.current.changeSubject('editor', { mode: SubjectMode.Specified, tags: [] }));

    expect(result.current.subjects.editor.mode).toBe(SubjectMode.Specified);
    expect(result.current.isChanged).toBe(false);
  });

  test('a stored Everyone-plus-others role is shown as Everyone and is not changed on load', async () => {
    mockLoad([
      { id: 'a1', roleName: 'editor', subject: EVERYONE },
      { id: 'a2', roleName: 'editor', subject: person('carol@acme.com') },
    ]);
    const { result } = await renderDraft();

    expect(result.current.subjects.editor).toEqual({ mode: SubjectMode.Everyone, tags: [] });
    expect(result.current.isChanged).toBe(false);
  });

  test('a role holding a subject the control cannot express is read-only and never changed', async () => {
    const raw: OrgUnitSubject = { type: 'claimsPredicate', source: 'tenant', function: OrgUnitSubjectFunction.TRUE };
    mockLoad([{ id: 'a1', roleName: 'editor', subject: raw }]);
    const { result } = await renderDraft();

    expect(result.current.subjects.editor.mode).toBe(SubjectMode.Foreign);
    expect(result.current.isChanged).toBe(false);
  });

  test('save sends the difference and reloads', async () => {
    const hook = await renderDraft();
    act(() => hook.result.current.changeSubject('editor', specified('carol@acme.com', 'new@acme.com')));
    act(() => hook.result.current.changeSubject('viewer', NOBODY));

    const outcome = await save(hook);

    expect(addOrgUnitAssignment).toHaveBeenCalledOnce();
    expect(addOrgUnitAssignment).toHaveBeenCalledWith(UNIT, {
      roleName: 'editor',
      subject: { ...person('carol@acme.com'), targets: ['carol@acme.com', 'new@acme.com'] },
    });
    expect(removeOrgUnitAssignment).toHaveBeenCalledTimes(2);
    expect(removeOrgUnitAssignment).toHaveBeenCalledWith(UNIT, 'a1');
    expect(removeOrgUnitAssignment).toHaveBeenCalledWith(UNIT, 'a2');
    expect(getOrgUnitAssignments).toHaveBeenCalledTimes(2);
    expect(outcome).toEqual({ isSuccess: true });
  });

  test("saving Everyone creates the sub assignment and deletes the role's other assignments", async () => {
    const hook = await renderDraft();
    act(() => hook.result.current.changeSubject('editor', { mode: SubjectMode.Everyone, tags: [] }));

    await save(hook);

    expect(addOrgUnitAssignment).toHaveBeenCalledWith(UNIT, { roleName: 'editor', subject: EVERYONE });
    expect(removeOrgUnitAssignment).toHaveBeenCalledOnce();
    expect(removeOrgUnitAssignment).toHaveBeenCalledWith(UNIT, 'a1');
  });

  test('saving Specified with nothing added stores nothing for the role', async () => {
    const hook = await renderDraft();
    act(() => hook.result.current.changeSubject('editor', { mode: SubjectMode.Specified, tags: [] }));

    await save(hook);

    expect(addOrgUnitAssignment).not.toHaveBeenCalled();
    expect(removeOrgUnitAssignment).toHaveBeenCalledWith(UNIT, 'a1');
  });

  test('save stops at the first failure and reloads what core holds', async () => {
    vi.mocked(removeOrgUnitAssignment).mockResolvedValue({ success: false, status: 500, errorMessage: 'boom' });
    const hook = await renderDraft();
    act(() => hook.result.current.changeSubject('editor', specified('new@acme.com')));
    act(() => hook.result.current.changeSubject('viewer', NOBODY));

    const outcome = await save(hook);

    expect(removeOrgUnitAssignment).toHaveBeenCalledOnce();
    expect(getOrgUnitAssignments).toHaveBeenCalledTimes(2);
    expect(outcome).toEqual({ isSuccess: false, errorMessage: 'boom' });
    expect(hook.result.current.isChanged).toBe(false);
  });

  test('hides the card when assignments answer 403 even if roles failed first with another error', async () => {
    vi.mocked(getOrgUnitRoles).mockResolvedValue({ success: false, status: 500 });
    vi.mocked(getOrgUnitAssignments).mockResolvedValue({ success: false, status: 403 });
    const { result } = renderHook(() => useUnitRolesDraft(UNIT));

    await waitFor(() => expect(result.current.status).toBe(RolesCardStatus.FORBIDDEN));
  });

  test('reports a failed save and clears the saving state when a call throws', async () => {
    vi.mocked(addOrgUnitAssignment).mockRejectedValue(new Error('network'));
    const hook = await renderDraft();
    act(() => hook.result.current.changeSubject('editor', specified('carol@acme.com', 'new@acme.com')));

    const outcome = await save(hook);

    expect(outcome).toEqual({ isSuccess: false });
    expect(hook.result.current.isSaving).toBe(false);
  });
});

describe('useUnitRolesDraft — role assignments not readable', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('reports forbidden without asking core when the caller cannot read assignments here', async () => {
    const { result } = renderHook(() => useUnitRolesDraft(UNIT, false));

    await waitFor(() => expect(result.current.status).toBe(RolesCardStatus.FORBIDDEN));
    expect(getOrgUnitRoles).not.toHaveBeenCalled();
    expect(getOrgUnitAssignments).not.toHaveBeenCalled();
  });
});
