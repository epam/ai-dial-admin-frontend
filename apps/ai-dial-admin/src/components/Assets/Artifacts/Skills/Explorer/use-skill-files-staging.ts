'use client';

import { useCallback, useMemo, useState } from 'react';

import { SKILL_MANIFEST_PATH } from './constants';
import { StagedFile } from './models';
import { getPathsUnder, isPathUnder, joinPath } from './utils';

interface Params {
  /** Paths of the files already in the skill bundle, relative to its root. */
  savedPaths: string[];
}

/**
 * The files half of a skill's staged edits: files added, saved files marked for removal, and temporary folders.
 * Everything is addressed by path inside the bundle. Nothing reaches Core from here; {@link useSkillStaging}
 * applies it on the owning view's Save.
 */
export const useSkillFilesStaging = ({ savedPaths }: Params) => {
  const [addedFiles, setAddedFiles] = useState<StagedFile[]>([]);
  const [removedPaths, setRemovedPaths] = useState<string[]>([]);
  const [draftFolders, setDraftFolders] = useState<string[]>([]);

  // The manifest is always listed, first, even if Core's listing omitted it.
  const filePaths = useMemo(() => {
    const visibleSaved = savedPaths.filter((path) => !removedPaths.includes(path));
    const added = addedFiles.map(({ path }) => path).filter((path) => !visibleSaved.includes(path));
    const all = [...visibleSaved, ...added];
    return all.includes(SKILL_MANIFEST_PATH) ? all : [SKILL_MANIFEST_PATH, ...all];
  }, [savedPaths, removedPaths, addedFiles]);

  /** Stages `file` at `path`, replacing a file already staged there; the manifest is edited through its own form. */
  const addFile = useCallback((path: string, file: File) => {
    if (path === SKILL_MANIFEST_PATH) {
      return;
    }
    setAddedFiles((prev) => [...prev.filter((staged) => staged.path !== path), { path, file }]);
    // Uploading over a path that was staged for removal overwrites it, so the removal is moot.
    setRemovedPaths((prev) => prev.filter((removed) => removed !== path));
  }, []);

  const removeFile = useCallback(
    (path: string) => {
      if (path === SKILL_MANIFEST_PATH) {
        return;
      }
      setAddedFiles((prev) => prev.filter((staged) => staged.path !== path));
      if (savedPaths.includes(path)) {
        setRemovedPaths((prev) => (prev.includes(path) ? prev : [...prev, path]));
      }
    },
    [savedPaths],
  );

  const removeFolder = useCallback(
    (folderPath: string) => {
      const paths = getPathsUnder(folderPath, filePaths);
      setAddedFiles((prev) => prev.filter((staged) => !isPathUnder(staged.path, folderPath)));
      setRemovedPaths((prev) => [
        ...prev,
        ...paths.filter((path) => savedPaths.includes(path) && !prev.includes(path)),
      ]);
      setDraftFolders((prev) => prev.filter((draft) => !isPathUnder(draft, folderPath)));
    },
    [filePaths, savedPaths],
  );

  const createFolder = useCallback((parentPath: string, name: string) => {
    const path = joinPath(parentPath, name);
    setDraftFolders((prev) => (prev.includes(path) ? prev : [...prev, path]));
    return path;
  }, []);

  const reset = useCallback(() => {
    setAddedFiles([]);
    setRemovedPaths([]);
    setDraftFolders([]);
  }, []);

  return {
    addedFiles,
    removedPaths,
    draftFolders,
    filePaths,
    isChanged: addedFiles.length > 0 || removedPaths.length > 0 || draftFolders.length > 0,
    addFile,
    removeFile,
    removeFolder,
    createFolder,
    reset,
  };
};
