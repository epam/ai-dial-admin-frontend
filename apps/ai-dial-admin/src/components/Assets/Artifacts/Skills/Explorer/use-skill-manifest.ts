'use client';

import { useCallback, useEffect, useState } from 'react';

import { getSkillManifest } from '@/src/app/[lang]/skills/actions';
import { ErrorI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { getErrorNotification } from '@/src/utils/notification';
import { parseSkillManifest, SkillManifest } from '@/src/utils/skill-manifest';

interface Params {
  /** The skill's path, or `undefined` when there is no skill to read. */
  skillPath?: string;
}

/**
 * `SKILL.md`'s last-saved content and the Description / body edits staged on top of it. The raw content is kept
 * beside the parsed fields because `buildSkillManifest` needs it to preserve frontmatter keys the form does not
 * edit (like `version`). The manifest is the explorer's default pane, so it is fetched on mount.
 */
export const useSkillManifest = ({ skillPath }: Params) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const [manifestContent, setManifestContent] = useState<string | undefined>(undefined);
  const [manifest, setManifest] = useState<SkillManifest | undefined>(undefined);
  const [stagedManifest, setStagedManifest] = useState<SkillManifest | undefined>(undefined);

  useEffect(() => {
    if (!skillPath || manifestContent !== undefined) {
      return;
    }
    let isCurrent = true;
    getSkillManifest(skillPath).then((result) => {
      if (!isCurrent) {
        return;
      }
      if (!result.success) {
        showNotification(getErrorNotification(result.errorHeader || t(ErrorI18nKey.ServerError), result.errorMessage));
        return;
      }
      const content = result.response as string;
      const parsed = parseSkillManifest(content);
      setManifestContent(content);
      setManifest(parsed);
      setStagedManifest(parsed);
    });
    return () => {
      isCurrent = false;
    };
  }, [skillPath, manifestContent, showNotification, t]);

  const isManifestChanged =
    !!manifest &&
    !!stagedManifest &&
    (stagedManifest.description !== manifest.description || stagedManifest.body !== manifest.body);

  const onChangeDescription = useCallback((description: string) => {
    setStagedManifest((prev) => (prev ? { ...prev, description } : prev));
  }, []);

  const onChangeBody = useCallback((body: string) => {
    setStagedManifest((prev) => (prev ? { ...prev, body } : prev));
  }, []);

  /** Drops what was read, e.g. when the skill it was read for has been replaced; the next render reads it again. */
  const reset = useCallback(() => {
    setManifestContent(undefined);
    setManifest(undefined);
    setStagedManifest(undefined);
  }, []);

  const discard = useCallback(() => {
    setStagedManifest(manifest);
  }, [manifest]);

  /** Records that `content` (built from the staged fields) is now what Core holds. */
  const markSaved = useCallback(
    (content: string) => {
      setManifestContent(content);
      setManifest(stagedManifest);
    },
    [stagedManifest],
  );

  return {
    manifestContent,
    manifest,
    stagedManifest,
    isManifestChanged,
    onChangeDescription,
    onChangeBody,
    reset,
    discard,
    markSaved,
  };
};
