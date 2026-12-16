'use client';

import { useCallback, useMemo, useState } from 'react';

import { SKILL_MANIFEST_PATH } from './constants';
import { ConflictResolution, StagedFile, UploadCandidate } from './models';
import { buildDuplicatePath, joinPath, resolveCandidatePath, validateUploadCandidates } from './utils';

interface Params {
  /** Folder every candidate is placed under; `''` is the bundle root. */
  targetFolder: string;
  /** Paths already in the tree, saved and staged. */
  filePaths: string[];
}

let candidateSeq = 0;
const toCandidate = (file: File, targetFolder: string): UploadCandidate => ({
  id: `skill-upload-candidate-${++candidateSeq}`,
  file,
  path: joinPath(targetFolder, resolveCandidatePath(file)),
});

/**
 * The files waiting in the upload popup. A candidate whose path already holds a file is not listed at once: it waits
 * in {@link pendingConflict} until the user chooses to replace the existing file or to keep both under a new name.
 */
export const useSkillUploadCandidates = ({ targetFolder, filePaths }: Params) => {
  const [candidates, setCandidates] = useState<UploadCandidate[]>([]);
  const [pendingConflicts, setPendingConflicts] = useState<UploadCandidate[]>([]);
  const [resolution, setResolution] = useState(ConflictResolution.Replace);

  // The root manifest always exists, and uploading one is reported as an error row rather than a conflict.
  const isConflicting = useCallback(
    (candidate: UploadCandidate) => candidate.path !== SKILL_MANIFEST_PATH && filePaths.includes(candidate.path),
    [filePaths],
  );

  const stage = useCallback(
    (next: UploadCandidate[]) => {
      setCandidates((prev) => [...prev, ...next.filter((candidate) => !isConflicting(candidate))]);
      setPendingConflicts((prev) => [...prev, ...next.filter(isConflicting)]);
    },
    [isConflicting],
  );

  const addFiles = useCallback(
    (files: File[]) => stage(files.map((file) => toCandidate(file, targetFolder))),
    [stage, targetFolder],
  );

  /** Starts over with `files`, e.g. when the popup opens. */
  const reset = useCallback(
    (files: File[] = [], entries: StagedFile[] = []) => {
      const initial = [
        ...files.map((file) => toCandidate(file, targetFolder)),
        ...entries.map(({ file, path }) => ({
          ...toCandidate(file, targetFolder),
          path: joinPath(targetFolder, path),
        })),
      ];
      setCandidates(initial.filter((candidate) => !isConflicting(candidate)));
      setPendingConflicts(initial.filter(isConflicting));
      setResolution(ConflictResolution.Replace);
    },
    [isConflicting, targetFolder],
  );

  const removeCandidate = useCallback((id: string) => {
    setCandidates((prev) => prev.filter((candidate) => candidate.id !== id));
  }, []);

  /** Answers the first waiting conflict; `null` drops that upload. */
  const resolveConflict = useCallback(
    (chosen: ConflictResolution | null) => {
      const [conflict, ...rest] = pendingConflicts;
      if (!conflict) {
        return;
      }
      setPendingConflicts(rest);
      setResolution(ConflictResolution.Replace);
      if (chosen == null) {
        return;
      }
      setCandidates((prev) => {
        if (chosen === ConflictResolution.Replace) {
          return [...prev, { ...conflict, replacesExisting: true }];
        }
        const taken = new Set([...filePaths, ...prev.map(({ path }) => path), ...rest.map(({ path }) => path)]);
        return [...prev, { ...conflict, path: buildDuplicatePath(conflict.path, taken) }];
      });
    },
    [filePaths, pendingConflicts],
  );

  const errors = useMemo(() => validateUploadCandidates(candidates), [candidates]);

  return {
    candidates,
    errors,
    pendingConflict: pendingConflicts[0],
    resolution,
    setResolution,
    addFiles,
    reset,
    removeCandidate,
    resolveConflict,
  };
};
