'use client';

import { FC, useMemo } from 'react';

import { Spinner } from '@epam/ai-dial-ui-kit';

import SkillManifestTab from '@/src/components/Assets/Artifacts/Skills/View/SkillManifestTab';
import { BasicI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { SKILL_MANIFEST_PATH } from './constants';
import { SkillEntryKind } from './models';
import SkillFilePreview from './SkillFilePreview';
import SkillFolderListing from './SkillFolderListing';
import { SkillStaging } from './use-skill-staging';
import { getChildEntries, getEntryName, getFolderPaths } from './utils';

interface Props {
  selectedPath: string;
  /** The skill's own path, for reading a saved file's preview. */
  skillPath: string;
  staging: SkillStaging;
  isReadOnly?: boolean;
  onSelect: (path: string) => void;
}

/** What the right-hand pane shows: the manifest form, a file preview or a folder's entries, by the selection. */
const SkillDetailPane: FC<Props> = ({ selectedPath, skillPath, staging, isReadOnly, onSelect }) => {
  const t = useI18n();
  const { filePaths, draftFolders, addedFiles } = staging.files;
  const { stagedManifest, onChangeDescription, onChangeBody } = staging.manifest;

  const isFolder = useMemo(
    () => getFolderPaths(filePaths, draftFolders).has(selectedPath),
    [filePaths, draftFolders, selectedPath],
  );
  const entries = useMemo(
    () =>
      isFolder
        ? getChildEntries(filePaths, draftFolders, selectedPath).map((entry) =>
            entry.kind === SkillEntryKind.Folder
              ? { ...entry, childCount: getChildEntries(filePaths, draftFolders, entry.path).length }
              : entry,
          )
        : [],
    [isFolder, filePaths, draftFolders, selectedPath],
  );

  const renderContent = () => {
    if (selectedPath === SKILL_MANIFEST_PATH) {
      return stagedManifest ? (
        <SkillManifestTab
          name={stagedManifest.name}
          description={stagedManifest.description}
          body={stagedManifest.body}
          onChangeDescription={onChangeDescription}
          onChangeBody={onChangeBody}
          disabled={isReadOnly}
        />
      ) : (
        <Spinner size={18} fullWidth ariaLabel={t(BasicI18nKey.Loading)} />
      );
    }
    if (isFolder) {
      return <SkillFolderListing folderPath={selectedPath} entries={entries} onOpen={onSelect} />;
    }
    return (
      <SkillFilePreview
        key={selectedPath}
        path={selectedPath}
        skillPath={skillPath}
        stagedFile={addedFiles.find((staged) => staged.path === selectedPath)?.file}
      />
    );
  };

  return (
    <section
      aria-label={t(SkillExplorerI18nKey.DetailPaneAriaLabel)}
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-auto"
    >
      <h3 className="dial-body-semi-text text-primary">
        {selectedPath === SKILL_MANIFEST_PATH ? selectedPath : getEntryName(selectedPath)}
      </h3>
      {renderContent()}
    </section>
  );
};

export default SkillDetailPane;
