import { notificationMock } from '@/test-mocks/notification';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSkillManifest } from '@/src/app/[lang]/skills/actions';
import { ErrorI18nKey } from '@/src/constants/i18n';
import { useSkillManifest } from '../use-skill-manifest';

vi.mock('@/src/app/[lang]/skills/actions', () => ({ getSkillManifest: vi.fn() }));

const CONTENT = '---\nname: my-skill\ndescription: Does a thing\n---\n# Body';

beforeEach(() => {
  vi.mocked(getSkillManifest).mockResolvedValue({ success: true, response: CONTENT });
});

describe('useSkillManifest', () => {
  test('reads SKILL.md on mount and exposes the parsed fields', async () => {
    const { result } = renderHook(() => useSkillManifest({ skillPath: 'public/skills/my-skill' }));

    await waitFor(() => expect(result.current.stagedManifest).toBeDefined());

    expect(getSkillManifest).toHaveBeenCalledWith('public/skills/my-skill');
    expect(result.current.stagedManifest).toMatchObject({ name: 'my-skill', description: 'Does a thing' });
    expect(result.current.isManifestChanged).toBe(false);
  });

  test('does not read anything without a skill path', () => {
    renderHook(() => useSkillManifest({}));

    expect(getSkillManifest).not.toHaveBeenCalled();
  });

  test('shows an error notification and stays empty when the read fails', async () => {
    vi.mocked(getSkillManifest).mockResolvedValue({ success: false, errorHeader: 'Boom', errorMessage: 'no' });
    const { result } = renderHook(() => useSkillManifest({ skillPath: 'p' }));

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());

    expect(result.current.stagedManifest).toBeUndefined();
  });

  test('falls back to the generic server error header', async () => {
    vi.mocked(getSkillManifest).mockResolvedValue({ success: false });
    renderHook(() => useSkillManifest({ skillPath: 'p' }));

    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: ErrorI18nKey.ServerError }),
      ),
    );
  });

  test('stages a description and a body edit and reports the change', async () => {
    const { result } = renderHook(() => useSkillManifest({ skillPath: 'p' }));
    await waitFor(() => expect(result.current.stagedManifest).toBeDefined());

    act(() => result.current.onChangeDescription('New description'));
    act(() => result.current.onChangeBody('# New body'));

    expect(result.current.stagedManifest).toMatchObject({ description: 'New description', body: '# New body' });
    expect(result.current.isManifestChanged).toBe(true);
  });

  test('discard reverts staged edits to the last-saved fields', async () => {
    const { result } = renderHook(() => useSkillManifest({ skillPath: 'p' }));
    await waitFor(() => expect(result.current.stagedManifest).toBeDefined());

    act(() => result.current.onChangeDescription('Changed'));
    act(() => result.current.discard());

    expect(result.current.stagedManifest?.description).toBe('Does a thing');
    expect(result.current.isManifestChanged).toBe(false);
  });

  test('markSaved makes the staged fields the new last-saved state', async () => {
    const { result } = renderHook(() => useSkillManifest({ skillPath: 'p' }));
    await waitFor(() => expect(result.current.stagedManifest).toBeDefined());

    act(() => result.current.onChangeDescription('Changed'));
    act(() => result.current.markSaved('saved content'));

    expect(result.current.manifestContent).toBe('saved content');
    expect(result.current.isManifestChanged).toBe(false);
  });

  test('reset drops the read content and reads it again', async () => {
    const { result } = renderHook(() => useSkillManifest({ skillPath: 'p' }));
    await waitFor(() => expect(result.current.stagedManifest).toBeDefined());

    act(() => result.current.reset());
    expect(result.current.stagedManifest).toBeUndefined();

    await waitFor(() => expect(result.current.stagedManifest).toBeDefined());
    expect(getSkillManifest).toHaveBeenCalledTimes(2);
  });
});
