import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ConflictResolution, UploadError } from '../models';
import { useSkillUploadCandidates } from '../use-skill-upload-candidates';

const FILE_PATHS = ['SKILL.md', 'notes.txt', 'scripts/build.py'];
const file = (name: string) => new File(['x'], name);

const renderCandidates = (targetFolder = '') =>
  renderHook(() => useSkillUploadCandidates({ targetFolder, filePaths: FILE_PATHS }));

describe('useSkillUploadCandidates', () => {
  test('preserves archive paths under the target folder', () => {
    const { result } = renderCandidates('docs');
    act(() => result.current.reset([], [{ path: 'lib/a.md', file: file('a.md') }]));
    expect(result.current.candidates.map(({ path }) => path)).toEqual(['docs/lib/a.md']);
  });

  test('lists added files under the target folder', () => {
    const { result } = renderCandidates('docs');

    act(() => result.current.addFiles([file('a.md'), file('b.md')]));

    expect(result.current.candidates.map(({ path }) => path)).toEqual(['docs/a.md', 'docs/b.md']);
    expect(result.current.errors.size).toBe(0);
  });

  test('lists a file at the root when the target folder is empty', () => {
    const { result } = renderCandidates('');

    act(() => result.current.addFiles([file('a.md')]));

    expect(result.current.candidates.map(({ path }) => path)).toEqual(['a.md']);
  });

  test('starts over with the given files', () => {
    const { result } = renderCandidates();

    act(() => result.current.addFiles([file('old.md')]));
    act(() => result.current.reset([file('new.md')]));

    expect(result.current.candidates.map(({ path }) => path)).toEqual(['new.md']);
  });

  test('starts empty when reset without files', () => {
    const { result } = renderCandidates();

    act(() => result.current.addFiles([file('old.md')]));
    act(() => result.current.reset());

    expect(result.current.candidates).toEqual([]);
  });

  test('removes a candidate by id', () => {
    const { result } = renderCandidates();
    act(() => result.current.addFiles([file('a.md'), file('b.md')]));

    act(() => result.current.removeCandidate(result.current.candidates[0].id));

    expect(result.current.candidates.map(({ path }) => path)).toEqual(['b.md']);
  });

  test('holds a file whose path is taken until the conflict is answered', () => {
    const { result } = renderCandidates();

    act(() => result.current.addFiles([file('notes.txt'), file('new.txt')]));

    expect(result.current.candidates.map(({ path }) => path)).toEqual(['new.txt']);
    expect(result.current.pendingConflict?.path).toBe('notes.txt');
    expect(result.current.resolution).toBe(ConflictResolution.Replace);
  });

  test('replacing lists the file and marks it as replacing the existing one', () => {
    const { result } = renderCandidates();
    act(() => result.current.addFiles([file('notes.txt')]));

    act(() => result.current.resolveConflict(ConflictResolution.Replace));

    expect(result.current.candidates).toEqual([expect.objectContaining({ path: 'notes.txt', replacesExisting: true })]);
    expect(result.current.pendingConflict).toBeUndefined();
  });

  test('duplicating lists the file under a free numbered name', () => {
    const { result } = renderCandidates();
    act(() => result.current.addFiles([file('notes.txt')]));

    act(() => result.current.resolveConflict(ConflictResolution.Duplicate));

    expect(result.current.candidates.map(({ path }) => path)).toEqual(['notes (1).txt']);
    expect(result.current.candidates[0].replacesExisting).toBeUndefined();
  });

  test('declining a conflict drops that file', () => {
    const { result } = renderCandidates();
    act(() => result.current.addFiles([file('notes.txt')]));

    act(() => result.current.resolveConflict(null));

    expect(result.current.candidates).toEqual([]);
    expect(result.current.pendingConflict).toBeUndefined();
  });

  test('asks about conflicts one at a time', () => {
    const { result } = renderCandidates();
    act(() => result.current.addFiles([file('notes.txt'), file('SKILL.md')]));
    // SKILL.md at the root is an error row, not a conflict.
    expect(result.current.pendingConflict?.path).toBe('notes.txt');
    expect(result.current.candidates.map(({ path }) => path)).toEqual(['SKILL.md']);
    expect(result.current.errors.size).toBe(1);

    act(() => result.current.resolveConflict(ConflictResolution.Replace));

    expect(result.current.pendingConflict).toBeUndefined();
  });

  test('reports a problem with a listed file', () => {
    const { result } = renderCandidates();

    act(() => result.current.addFiles([file('a;b.txt')]));

    expect([...result.current.errors.values()]).toEqual([UploadError.InvalidName]);
  });

  test('lets the user pick the resolution', () => {
    const { result } = renderCandidates();
    act(() => result.current.addFiles([file('notes.txt')]));

    act(() => result.current.setResolution(ConflictResolution.Duplicate));

    expect(result.current.resolution).toBe(ConflictResolution.Duplicate);
  });
});
