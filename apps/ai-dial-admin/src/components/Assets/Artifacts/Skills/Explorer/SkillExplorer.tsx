'use client';

import { ChangeEvent, FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { DropdownItem } from '@epam/ai-dial-ui-kit';
import { IconTrashX } from '@tabler/icons-react';

import StoredFilesPicker from '@/src/components/Common/StoredFilesPicker/StoredFilesPicker';
import { ButtonsI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { getErrorNotification } from '@/src/utils/notification';
import { getAddMenuItems } from './add-menu-items';
import { SKILL_MANIFEST_PATH } from './constants';
import { SkillEntryKind, StagedFile, UploadCandidate } from './models';
import { extractSkillArchive } from './skill-archive';
import SkillAddMenu from './SkillAddMenu';
import SkillCreateFolderModal from './SkillCreateFolderModal';
import SkillDetailPane from './SkillDetailPane';
import SkillFileDropOverlay from './SkillFileDropOverlay';
import SkillFilesPanel from './SkillFilesPanel';
import SkillUploadDialog from './SkillUploadDialog';
import { useSkillFileDropZone } from './use-skill-file-drop-zone';
import { SkillStaging } from './use-skill-staging';
import {
  getAddTargetFolder,
  getChildEntries,
  getFolderAndAncestors,
  getFolderPaths,
  getParentPath,
  isPathUnder,
} from './utils';

interface Props {
  /** The skill's own path, for previewing saved files. */
  skillPath: string;
  staging: SkillStaging;
  isReadOnly?: boolean;
}

interface UploadRequest {
  targetFolder: string;
  /** Files to list in the popup as soon as it opens. */
  files?: File[];
  entries?: StagedFile[];
}

/**
 * The two-pane skill editor shared by `Assets > Skills` and Skill Publications: the bundle's files and folders on
 * the left, the selected manifest, file or folder on the right. It owns only what is on screen (selection, open
 * folders, open dialogs); every edit goes into the `staging` the owning view saves.
 */
const SkillExplorer: FC<Props> = ({ skillPath, staging, isReadOnly }) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const archiveInput = useRef<HTMLInputElement>(null);
  const archiveTarget = useRef('');
  const { filePaths, draftFolders, addFile, removeFile, removeFolder, createFolder } = staging.files;

  const [selectedPath, setSelectedPath] = useState(SKILL_MANIFEST_PATH);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());
  // Each dialog remembers the folder it was opened for; `undefined` means it is closed.
  const [createFolderParent, setCreateFolderParent] = useState<string | undefined>(undefined);
  const [pickerTarget, setPickerTarget] = useState<string | undefined>(undefined);
  const [uploadRequest, setUploadRequest] = useState<UploadRequest | undefined>(undefined);

  const folderPaths = useMemo(() => getFolderPaths(filePaths, draftFolders), [filePaths, draftFolders]);

  // A selection that no longer exists — removed, discarded, or dropped by a save — falls back to the manifest.
  useEffect(() => {
    if (selectedPath !== SKILL_MANIFEST_PATH && !filePaths.includes(selectedPath) && !folderPaths.has(selectedPath)) {
      setSelectedPath(SKILL_MANIFEST_PATH);
    }
  }, [selectedPath, filePaths, folderPaths]);

  const reveal = useCallback((folderPath: string) => {
    setExpandedPaths((prev) => new Set([...prev, ...getFolderAndAncestors(folderPath)]));
  }, []);

  const onSelect = useCallback(
    (path: string) => {
      setSelectedPath(path);
      reveal(folderPaths.has(path) ? path : getParentPath(path));
    },
    [folderPaths, reveal],
  );

  const onRemove = useCallback(
    (path: string, kind: SkillEntryKind) => {
      if (kind === SkillEntryKind.Folder) {
        removeFolder(path);
      } else {
        removeFile(path);
      }
      if (isPathUnder(selectedPath, path)) {
        setSelectedPath(SKILL_MANIFEST_PATH);
      }
    },
    [removeFile, removeFolder, selectedPath],
  );

  const getTarget = useCallback(() => getAddTargetFolder(selectedPath, folderPaths), [selectedPath, folderPaths]);

  const onOpenUpload = useCallback((targetFolder: string) => setUploadRequest({ targetFolder }), []);

  const onOpenArchive = useCallback((targetFolder: string) => {
    archiveTarget.current = targetFolder;
    archiveInput.current?.click();
  }, []);

  const onArchiveSelected = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const archive = event.target.files?.[0];
      event.target.value = '';
      if (!archive || isReadOnly) return;
      const targetFolder = archiveTarget.current;
      try {
        const entries = await extractSkillArchive(archive);
        setUploadRequest({ targetFolder, entries });
      } catch {
        showNotification(getErrorNotification(undefined, t(SkillExplorerI18nKey.ImportArchiveError)));
      }
    },
    [isReadOnly, showNotification, t],
  );

  const onPick = useCallback(
    (files: File[]) => setUploadRequest({ targetFolder: pickerTarget ?? getTarget(), files }),
    [getTarget, pickerTarget],
  );

  const onCommitUpload = useCallback(
    (candidates: UploadCandidate[]) => {
      candidates.forEach(({ path, file }) => {
        addFile(path, file);
        reveal(getParentPath(path));
      });
      setUploadRequest(undefined);
    },
    [addFile, reveal],
  );

  const onCreateFolder = useCallback(
    (name: string) => {
      const path = createFolder(createFolderParent ?? '', name);
      reveal(path);
      setSelectedPath(path);
      setCreateFolderParent(undefined);
    },
    [createFolder, createFolderParent, reveal],
  );

  const siblingNames = useMemo(
    () =>
      createFolderParent == null
        ? []
        : getChildEntries(filePaths, draftFolders, createFolderParent).map((entry) => entry.name),
    [filePaths, draftFolders, createFolderParent],
  );

  const getFolderMenuItems = useCallback(
    (folderPath: string): DropdownItem[] => [
      ...getAddMenuItems(t, {
        onCreateFolder: () => setCreateFolderParent(folderPath),
        onUploadFromDevice: () => onOpenUpload(folderPath),
        onAddFromDialFiles: () => setPickerTarget(folderPath),
        onImportArchive: () => onOpenArchive(folderPath),
      }),
      {
        key: 'remove',
        label: t(ButtonsI18nKey.Remove),
        danger: true,
        icon: <IconTrashX {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
        onClick: () => onRemove(folderPath, SkillEntryKind.Folder),
      },
    ],
    [onOpenArchive, onOpenUpload, onRemove, t],
  );

  const onFilesDropped = useCallback(
    (files: File[]) => {
      if (!isReadOnly && uploadRequest == null) {
        setUploadRequest({ targetFolder: getTarget(), files });
      }
    },
    [getTarget, isReadOnly, uploadRequest],
  );
  const { isDragActive, dropZoneHandlers } = useSkillFileDropZone(onFilesDropped);

  return (
    <div
      className="relative flex min-h-[480px] flex-1 flex-col gap-6 lg:min-h-0 lg:flex-row"
      {...(isReadOnly ? undefined : dropZoneHandlers)}
    >
      <input ref={archiveInput} type="file" accept=".zip,application/zip" hidden onChange={onArchiveSelected} />
      <SkillFileDropOverlay isVisible={isDragActive && uploadRequest == null} />
      <SkillFilesPanel
        filePaths={filePaths}
        draftFolders={draftFolders}
        selectedPath={selectedPath}
        expandedPaths={expandedPaths}
        isReadOnly={isReadOnly}
        headerAction={
          <SkillAddMenu
            onCreateFolder={() => setCreateFolderParent(getTarget())}
            onUploadFromDevice={() => onOpenUpload(getTarget())}
            onAddFromDialFiles={() => setPickerTarget(getTarget())}
            onImportArchive={() => onOpenArchive(getTarget())}
          />
        }
        onSelect={onSelect}
        onExpandedPathsChange={setExpandedPaths}
        onRemove={onRemove}
        getFolderMenuItems={getFolderMenuItems}
      />
      <SkillDetailPane
        selectedPath={selectedPath}
        skillPath={skillPath}
        staging={staging}
        isReadOnly={isReadOnly}
        onSelect={onSelect}
      />

      <SkillCreateFolderModal
        isOpen={createFolderParent != null}
        siblingNames={siblingNames}
        onClose={() => setCreateFolderParent(undefined)}
        onCreate={onCreateFolder}
      />
      <StoredFilesPicker
        isOpen={pickerTarget != null}
        header={t(SkillExplorerI18nKey.AddFromDialFiles)}
        errorMessage={t(SkillExplorerI18nKey.PickFilesError)}
        portalId="skillExplorerDialFiles"
        onClose={() => setPickerTarget(undefined)}
        onPick={onPick}
      />
      <SkillUploadDialog
        isOpen={uploadRequest != null}
        targetFolder={uploadRequest?.targetFolder ?? ''}
        initialFiles={uploadRequest?.files}
        initialEntries={uploadRequest?.entries}
        filePaths={filePaths}
        onClose={() => setUploadRequest(undefined)}
        onCommit={onCommitUpload}
      />
    </div>
  );
};

export default SkillExplorer;
