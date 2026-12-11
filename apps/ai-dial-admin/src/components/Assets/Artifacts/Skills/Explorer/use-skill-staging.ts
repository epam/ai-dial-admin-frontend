'use client';

import { useCallback } from 'react';

import { removeSkillFile, uploadSkillFile } from '@/src/app/[lang]/skills/actions';
import { ServerActionResponse } from '@/src/models/server-action';
import { buildSkillManifest } from '@/src/utils/skill-manifest';
import { SKILL_MANIFEST_PATH } from './constants';
import { useSkillFilesStaging } from './use-skill-files-staging';
import { useSkillManifest } from './use-skill-manifest';

interface Params {
  /** The skill's path, or `undefined` when there is no skill to edit. */
  skillPath?: string;
  /** Paths of the files already in the skill bundle, relative to its root. */
  savedPaths: string[];
}

const toFormData = (file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  return formData;
};

/**
 * Everything staged on a skill — files, folders and the `SKILL.md` fields — shared by the `Assets > Skills` view
 * and the Skill Publications view. Nothing reaches Core until {@link apply} runs on the owning view's Save;
 * {@link discard} reverts it all without contacting Core.
 */
export const useSkillStaging = ({ skillPath, savedPaths }: Params) => {
  const files = useSkillFilesStaging({ savedPaths });
  const manifest = useSkillManifest({ skillPath });

  const { reset: resetFiles } = files;
  const { reset: resetManifest, discard: discardManifest } = manifest;

  const reset = useCallback(() => {
    resetFiles();
    resetManifest();
  }, [resetFiles, resetManifest]);

  const discard = useCallback(() => {
    resetFiles();
    discardManifest();
  }, [resetFiles, discardManifest]);

  const { manifestContent, manifest: savedManifest, stagedManifest, isManifestChanged, markSaved } = manifest;
  const { addedFiles, removedPaths } = files;

  /**
   * Writes the staged changes to the skill at `path`: the manifest, then the removals, then the uploads, so a path
   * freed by a removal can be reused in the same save. Folders are not written — Core stores a folder only as the
   * path of a file in it. Stops at the first failure and returns it; what was already written stays written.
   * Core's per-file delete is unconditional, so no etag is sent: reusing one across the loop would send an
   * increasingly stale aggregate etag after the first mutation and fail with 412.
   */
  const apply = useCallback(
    async (path: string): Promise<ServerActionResponse> => {
      if (isManifestChanged && manifestContent && savedManifest && stagedManifest) {
        const content = buildSkillManifest(manifestContent, {
          name: savedManifest.name,
          description: stagedManifest.description,
          body: stagedManifest.body,
        });
        const result = await uploadSkillFile(
          path,
          SKILL_MANIFEST_PATH,
          toFormData(new File([content], SKILL_MANIFEST_PATH, { type: 'text/markdown' })),
        );
        if (!result.success) {
          return result;
        }
        markSaved(content);
      }
      for (const removedPath of removedPaths) {
        const result = await removeSkillFile(path, removedPath);
        if (!result.success) {
          return result;
        }
      }
      for (const { path: filePath, file } of addedFiles) {
        const result = await uploadSkillFile(path, filePath, toFormData(file));
        if (!result.success) {
          return result;
        }
      }
      resetFiles();
      return { success: true };
    },
    [
      addedFiles,
      isManifestChanged,
      manifestContent,
      markSaved,
      removedPaths,
      resetFiles,
      savedManifest,
      stagedManifest,
    ],
  );

  return {
    files,
    manifest,
    isChanged: files.isChanged || isManifestChanged,
    reset,
    discard,
    apply,
  };
};

export type SkillStaging = ReturnType<typeof useSkillStaging>;
