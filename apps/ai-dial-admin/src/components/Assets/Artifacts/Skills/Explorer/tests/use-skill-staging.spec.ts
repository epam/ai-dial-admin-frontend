import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSkillManifest, removeSkillFile, uploadSkillFile } from '@/src/app/[lang]/skills/actions';
import { useSkillStaging } from '../use-skill-staging';

vi.mock('@/src/app/[lang]/skills/actions', () => ({
  getSkillManifest: vi.fn(),
  uploadSkillFile: vi.fn(),
  removeSkillFile: vi.fn(),
}));

const CONTENT = '---\nname: my-skill\ndescription: Does a thing\nversion: 1\n---\n# Body';
const SAVED = ['SKILL.md', 'notes.txt', 'scripts/build.py'];
const SKILL = 'public/skills/my-skill';

const renderStaging = async () => {
  const hook = renderHook(() => useSkillStaging({ skillPath: SKILL, savedPaths: SAVED }));
  await waitFor(() => expect(hook.result.current.manifest.stagedManifest).toBeDefined());
  return hook;
};

beforeEach(() => {
  vi.mocked(getSkillManifest).mockResolvedValue({ success: true, response: CONTENT });
  vi.mocked(uploadSkillFile).mockResolvedValue({ success: true });
  vi.mocked(removeSkillFile).mockResolvedValue({ success: true });
});

describe('useSkillStaging', () => {
  test('is unchanged until something is staged', async () => {
    const { result } = await renderStaging();

    expect(result.current.isChanged).toBe(false);
  });

  test('is changed by a manifest edit, a file change or a temporary folder', async () => {
    const { result } = await renderStaging();

    act(() => result.current.manifest.onChangeDescription('New'));
    expect(result.current.isChanged).toBe(true);

    act(() => result.current.discard());
    act(() => result.current.files.removeFile('notes.txt'));
    expect(result.current.isChanged).toBe(true);

    act(() => result.current.discard());
    act(() => {
      result.current.files.createFolder('', 'docs');
    });
    expect(result.current.isChanged).toBe(true);
  });

  test('apply writes the manifest, then the removals, then the uploads, at their paths', async () => {
    const { result } = await renderStaging();
    const upload = new File(['x'], 'a.md');
    act(() => {
      result.current.manifest.onChangeDescription('New description');
      result.current.files.removeFile('scripts/build.py');
      result.current.files.addFile('docs/a.md', upload);
    });

    let outcome;
    await act(async () => {
      outcome = await result.current.apply(SKILL);
    });

    expect(outcome).toEqual({ success: true });
    expect(vi.mocked(uploadSkillFile).mock.calls.map((call) => call[1])).toEqual(['SKILL.md', 'docs/a.md']);
    expect(removeSkillFile).toHaveBeenCalledOnce();
    expect(removeSkillFile).toHaveBeenCalledWith(SKILL, 'scripts/build.py');
    const manifestUpload = vi.mocked(uploadSkillFile).mock.calls[0][2].get('file') as File;
    expect(await manifestUpload.text()).toContain('version: 1');
    expect(await manifestUpload.text()).toContain('New description');
    expect(vi.mocked(uploadSkillFile).mock.calls[1][2].get('file')).toBe(upload);
  });

  test('apply clears the staged files and marks the manifest saved', async () => {
    const { result } = await renderStaging();
    act(() => {
      result.current.manifest.onChangeBody('# Changed');
      result.current.files.addFile('a.md', new File(['x'], 'a.md'));
    });

    await act(async () => {
      await result.current.apply(SKILL);
    });

    expect(result.current.isChanged).toBe(false);
  });

  test('apply writes nothing for a temporary folder that holds no file', async () => {
    const { result } = await renderStaging();
    act(() => {
      result.current.files.createFolder('', 'docs');
    });

    await act(async () => {
      await result.current.apply(SKILL);
    });

    expect(uploadSkillFile).not.toHaveBeenCalled();
    expect(removeSkillFile).not.toHaveBeenCalled();
    expect(result.current.files.draftFolders).toEqual([]);
  });

  test('apply stops at the first failure and returns it, keeping the rest staged', async () => {
    vi.mocked(removeSkillFile).mockResolvedValue({ success: false, errorHeader: 'Nope' });
    const { result } = await renderStaging();
    act(() => {
      result.current.files.removeFile('notes.txt');
      result.current.files.addFile('a.md', new File(['x'], 'a.md'));
    });

    let outcome;
    await act(async () => {
      outcome = await result.current.apply(SKILL);
    });

    expect(outcome).toEqual({ success: false, errorHeader: 'Nope' });
    expect(uploadSkillFile).not.toHaveBeenCalled();
    expect(result.current.isChanged).toBe(true);
  });

  test('a rejected manifest write is returned and leaves the edit staged', async () => {
    vi.mocked(uploadSkillFile).mockResolvedValue({ success: false, errorMessage: 'invalid frontmatter' });
    const { result } = await renderStaging();
    act(() => result.current.manifest.onChangeDescription('Bad'));

    let outcome;
    await act(async () => {
      outcome = await result.current.apply(SKILL);
    });

    expect(outcome).toMatchObject({ success: false });
    expect(result.current.manifest.isManifestChanged).toBe(true);
  });

  test('discard reverts everything without contacting Core', async () => {
    const { result } = await renderStaging();
    act(() => {
      result.current.manifest.onChangeDescription('New');
      result.current.files.removeFile('notes.txt');
    });

    act(() => result.current.discard());

    expect(result.current.isChanged).toBe(false);
    expect(uploadSkillFile).not.toHaveBeenCalled();
    expect(removeSkillFile).not.toHaveBeenCalled();
  });
});
