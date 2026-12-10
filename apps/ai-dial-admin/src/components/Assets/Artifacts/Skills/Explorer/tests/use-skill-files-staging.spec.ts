import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { useSkillFilesStaging } from '../use-skill-files-staging';

const SAVED = ['SKILL.md', 'notes.txt', 'scripts/build.py', 'scripts/lib/util.py'];
const file = (name: string) => new File(['x'], name);

const renderStaging = (savedPaths = SAVED) => renderHook(() => useSkillFilesStaging({ savedPaths }));

describe('useSkillFilesStaging', () => {
  test('starts unchanged and lists the saved files', () => {
    const { result } = renderStaging();

    expect(result.current.isChanged).toBe(false);
    expect(result.current.filePaths).toEqual(SAVED);
  });

  test('always lists SKILL.md first, even when the listing omits it', () => {
    const { result } = renderStaging(['notes.txt']);

    expect(result.current.filePaths).toEqual(['SKILL.md', 'notes.txt']);
  });

  test('adds a file at a path and marks the state changed', () => {
    const { result } = renderStaging();

    act(() => result.current.addFile('docs/a.md', file('a.md')));

    expect(result.current.filePaths).toContain('docs/a.md');
    expect(result.current.addedFiles).toHaveLength(1);
    expect(result.current.isChanged).toBe(true);
  });

  test('keeps two files with the same name in different folders', () => {
    const { result } = renderStaging();

    act(() => {
      result.current.addFile('a/x.md', file('x.md'));
      result.current.addFile('b/x.md', file('x.md'));
    });

    expect(result.current.addedFiles.map(({ path }) => path)).toEqual(['a/x.md', 'b/x.md']);
  });

  test('replaces a file already staged at the same path', () => {
    const { result } = renderStaging();
    const replacement = file('replacement.md');

    act(() => {
      result.current.addFile('a.md', file('a.md'));
      result.current.addFile('a.md', replacement);
    });

    expect(result.current.addedFiles).toHaveLength(1);
    expect(result.current.addedFiles[0].file).toBe(replacement);
  });

  test('ignores a file staged at the manifest path', () => {
    const { result } = renderStaging();

    act(() => result.current.addFile('SKILL.md', file('SKILL.md')));

    expect(result.current.addedFiles).toEqual([]);
  });

  test('removing a saved file stages its removal', () => {
    const { result } = renderStaging();

    act(() => result.current.removeFile('notes.txt'));

    expect(result.current.removedPaths).toEqual(['notes.txt']);
    expect(result.current.filePaths).not.toContain('notes.txt');
  });

  test('removing a staged file drops it without staging a removal', () => {
    const { result } = renderStaging();

    act(() => result.current.addFile('docs/a.md', file('a.md')));
    act(() => result.current.removeFile('docs/a.md'));

    expect(result.current.addedFiles).toEqual([]);
    expect(result.current.removedPaths).toEqual([]);
    expect(result.current.isChanged).toBe(false);
  });

  test('cannot remove the manifest', () => {
    const { result } = renderStaging();

    act(() => result.current.removeFile('SKILL.md'));

    expect(result.current.removedPaths).toEqual([]);
  });

  test('re-adding a path staged for removal cancels the removal', () => {
    const { result } = renderStaging();

    act(() => result.current.removeFile('notes.txt'));
    act(() => result.current.addFile('notes.txt', file('notes.txt')));

    expect(result.current.removedPaths).toEqual([]);
    expect(result.current.addedFiles.map(({ path }) => path)).toEqual(['notes.txt']);
  });

  test('removing a folder stages saved files for removal and drops staged ones and temporary folders', () => {
    const { result } = renderStaging();

    act(() => {
      result.current.addFile('scripts/new.py', file('new.py'));
      result.current.createFolder('scripts', 'tmp');
    });
    act(() => result.current.removeFolder('scripts'));

    expect(result.current.removedPaths.sort()).toEqual(['scripts/build.py', 'scripts/lib/util.py']);
    expect(result.current.addedFiles).toEqual([]);
    expect(result.current.draftFolders).toEqual([]);
    expect(result.current.filePaths).toEqual(['SKILL.md', 'notes.txt']);
  });

  test('removing a folder leaves a sibling that shares its prefix alone', () => {
    const { result } = renderStaging(['SKILL.md', 'scripts/a.py', 'scripts-old/b.py']);

    act(() => result.current.removeFolder('scripts'));

    expect(result.current.removedPaths).toEqual(['scripts/a.py']);
  });

  test('creates a temporary folder under a parent and marks the state changed', () => {
    const { result } = renderStaging();

    let path = '';
    act(() => {
      path = result.current.createFolder('scripts', 'tests');
    });

    expect(path).toBe('scripts/tests');
    expect(result.current.draftFolders).toEqual(['scripts/tests']);
    expect(result.current.isChanged).toBe(true);
  });

  test('reset clears every staged change', () => {
    const { result } = renderStaging();

    act(() => {
      result.current.addFile('a.md', file('a.md'));
      result.current.removeFile('notes.txt');
      result.current.createFolder('', 'docs');
    });
    act(() => result.current.reset());

    expect(result.current.isChanged).toBe(false);
    expect(result.current.filePaths).toEqual(SAVED);
  });
});
