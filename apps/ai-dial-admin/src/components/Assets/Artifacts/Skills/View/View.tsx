'use client';

import classNames from 'classnames';
import { useRouter } from 'next/navigation';
import { FC, useCallback, useEffect, useMemo, useState } from 'react';

import { moveSkills, removeSkill } from '@/src/app/[lang]/skills/actions';
import SkillExplorer from '@/src/components/Assets/Artifacts/Skills/Explorer/SkillExplorer';
import { useSkillStaging } from '@/src/components/Assets/Artifacts/Skills/Explorer/use-skill-staging';
import SkillAssetProperties from '@/src/components/Assets/Artifacts/Skills/View/Properties';
import SkillHeader from '@/src/components/EntityHeaderControls/SkillHeader';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { ROOT_FOLDER } from '@/src/constants/file';
import { ErrorI18nKey } from '@/src/constants/i18n';
import { ENTITY_VIEW_CLASS_NAME, DETAIL_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import { useSkillFolder } from '@/src/context/assets/SkillFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useEntityReadOnlyAt } from '@/src/hooks/use-entity-read-only-at';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
import { useI18n } from '@/src/locales/client';
import { DialSkillResource } from '@/src/models/dial/resource';
import { ApplicationRoute } from '@/src/types/routes';
import { getUpdateNotificationDescription, getUpdateNotificationTitle } from '@/src/utils/entities/update-entity';
import { removeTrailingSlash } from '@/src/utils/files/path';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { addTrailingSlash } from '@/src/utils/url';

interface Props {
  skill: DialSkillResource;
}

/**
 * `Assets > Skills` detail view: the skill's read-only metadata above one file explorer (`SkillExplorer`) — no tabs.
 * No Audit tab, no Core-sync banner, no JSON editor, no version control (Skill has no version concept exposed at
 * this layer — see `SkillButtonsWrapper`'s doc comment for why it isn't the generic `AssetHeader`). Files,
 * folders, the destination folder, and `SKILL.md`'s description and body are all staged locally (see
 * `useSkillStaging`) and only committed to Core on Save, matching every other asset's Save/Discard pattern.
 */
const SkillView: FC<Props> = ({ skill: originalSkill }) => {
  const t = useI18n();
  const router = useRouter();
  const { fetchFiles } = useSkillFolder();
  const { showNotification } = useNotification();
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  useEntityReadOnlyAt(ApplicationRoute.Skills, originalSkill.folderId);

  const [selectedSkill, setSelectedSkill] = useState(structuredClone(originalSkill));

  const savedPaths = useMemo(() => originalSkill.files.map((file) => file.name), [originalSkill.files]);
  const staging = useSkillStaging({ skillPath: originalSkill.path, savedPaths });
  const { reset: resetStaging, discard: discardStaging, apply: applyStaging } = staging;

  useEffect(() => {
    setSelectedSkill(structuredClone(originalSkill));
    resetStaging();
  }, [originalSkill, resetStaging]);

  const isNeedToMove = removeTrailingSlash(selectedSkill.folderId) !== removeTrailingSlash(originalSkill.folderId);
  const isChanged = staging.isChanged || isNeedToMove;

  const onDiscard = useCallback(() => {
    setSelectedSkill(structuredClone(originalSkill));
    discardStaging();
  }, [originalSkill, discardStaging]);

  const onSave = useCallback(async () => {
    try {
      const result = await applyStaging(originalSkill.path);
      if (!result.success) {
        showNotification(
          getErrorNotification(
            result.errorHeader || t(ErrorI18nKey.ServerError),
            result.errorMessage,
            result.requestId,
          ),
        );
        return;
      }

      let newPath = originalSkill.path;
      if (isNeedToMove) {
        const newFolderId = removeTrailingSlash(selectedSkill.folderId);
        const [moveResult] = await moveSkills([originalSkill.path], newFolderId);

        if (!moveResult?.success) {
          // `moveResult?.errorHeader`/`errorMessage` fall back to a generic message rather than
          // rendering a blank toast when Core's response carries neither — a silent-looking failure
          // is otherwise indistinguishable from the Save button doing nothing at all.
          showNotification(
            getErrorNotification(
              moveResult?.errorHeader || t(ErrorI18nKey.ServerError),
              moveResult?.errorMessage,
              moveResult?.requestId,
            ),
          );
          return;
        }
        newPath = `${newFolderId}/${originalSkill.name}`;
      }

      showNotification(
        getSuccessNotification(
          getUpdateNotificationTitle(ApplicationRoute.Skills, t),
          getUpdateNotificationDescription(ApplicationRoute.Skills, originalSkill.name, t),
        ),
      );

      if (isNeedToMove) {
        // A move invalidates the whole folder tree, not just the destination — the skill's old
        // folder now has one fewer child too. Reset from the root and let the tree lazy-reload,
        // matching `Assets > Toolsets`' own post-move refresh.
        fetchFiles(addTrailingSlash(ROOT_FOLDER), true);
        router.push(getUrnForEntity(ApplicationRoute.Skills, { name: originalSkill.name, path: newPath }));
      } else {
        fetchFiles(originalSkill.folderId);
      }
      router.refresh();
    } catch (e) {
      // Any of the above server actions rejecting (rather than resolving `{ success: false }`) would
      // otherwise surface as a silent no-op — no notification, no console output — indistinguishable
      // from the Save button doing nothing at all.
      console.error('Failed to save skill changes', e);
      showNotification(getErrorNotification(t(ErrorI18nKey.ServerError)));
    }
  }, [originalSkill, selectedSkill, isNeedToMove, applyStaging, showNotification, t, router, fetchFiles]);

  const onRemoveSkill = useCallback(
    (path: string) => removeSkill(path, originalSkill.etag || DEFAULT_ETAG),
    [originalSkill.etag],
  );

  return (
    <div className={ENTITY_VIEW_CLASS_NAME}>
      <SkillHeader
        view={ApplicationRoute.Skills}
        entity={selectedSkill}
        etag={originalSkill.etag}
        isChanged={isChanged}
        onDiscard={onDiscard}
        onSave={onSave}
        onRemove={onRemoveSkill}
        getAssetContext={useSkillFolder}
      />
      <div className={classNames(DETAIL_VIEW_SCROLL_CLASS_NAME, 'flex flex-col')}>
        <SkillAssetProperties skill={selectedSkill} />
        <div className="detail-body flex flex-col flex-1 min-h-0">
          <SkillExplorer skillPath={originalSkill.path} staging={staging} isReadOnly={isReadOnlyAdmin} />
        </div>
      </div>
    </div>
  );
};

export default SkillView;
