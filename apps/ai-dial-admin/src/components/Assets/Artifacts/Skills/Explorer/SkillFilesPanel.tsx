'use client';

import { FC, ReactNode, useCallback, useMemo } from 'react';

import { DialFile, DialFileNodeType, DialFoldersTree } from '@epam/ai-dial-react-file-manager';
import { DropdownItem, ElementSize } from '@epam/ai-dial-ui-kit';

import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { SKILL_MANIFEST_PATH } from './constants';
import { SkillEntryKind } from './models';
import { buildSkillFileTree } from './utils';

interface Props {
  filePaths: string[];
  draftFolders: string[];
  selectedPath: string;
  expandedPaths: Set<string>;
  /** The Add menu; the panel only gives it a place in the header. */
  headerAction?: ReactNode;
  isReadOnly?: boolean;
  onSelect: (path: string) => void;
  onExpandedPathsChange: (paths: Set<string>) => void;
  onRemove: (path: string, kind: SkillEntryKind) => void;
  /** Items of a folder's own menu, which opens from the row's more button or a right-click. */
  getFolderMenuItems?: (folderPath: string) => DropdownItem[];
}

/** The Files panel: a header with the file count and Add menu above the bundle's tree, with Remove on each file. */
const SkillFilesPanel: FC<Props> = ({
  filePaths,
  draftFolders,
  selectedPath,
  expandedPaths,
  headerAction,
  isReadOnly,
  onSelect,
  onExpandedPathsChange,
  onRemove,
  getFolderMenuItems,
}) => {
  const t = useI18n();
  const items = useMemo(() => buildSkillFileTree(filePaths, draftFolders), [filePaths, draftFolders]);

  const onItemClick = useCallback((item: DialFile) => onSelect(item.path), [onSelect]);

  const getContextMenuItems = useCallback(
    (item: DialFile) =>
      !isReadOnly && getFolderMenuItems && item.nodeType === DialFileNodeType.FOLDER
        ? getFolderMenuItems(item.path)
        : [],
    [getFolderMenuItems, isReadOnly],
  );

  const renderItemActions = useCallback(
    (item: DialFile) => {
      // A folder's Remove is in its menu, so a folder row does not carry a second button.
      if (isReadOnly || item.path === SKILL_MANIFEST_PATH || item.nodeType === DialFileNodeType.FOLDER) {
        return null;
      }
      return (
        <RemoveButton
          size={ElementSize.Small}
          aria-label={t(SkillExplorerI18nKey.RemoveEntry, { name: item.name })}
          onClick={(event) => {
            event.stopPropagation();
            onRemove(item.path, SkillEntryKind.File);
          }}
        />
      );
    },
    [isReadOnly, onRemove, t],
  );

  return (
    <section className="flex min-h-0 w-full flex-col gap-4 border-b border-tertiary pb-6 lg:w-80 lg:shrink-0 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
      <div className="flex items-center justify-between gap-2">
        <h3 className="dial-body-semi-text text-primary">
          {t(SkillExplorerI18nKey.FilesTitle)}: {filePaths.length}
        </h3>
        {!isReadOnly && headerAction}
      </div>
      <div className="min-h-0 overflow-auto">
        <DialFoldersTree
          items={items}
          showFiles
          rootItemPath=""
          selectedPath={selectedPath}
          expandedPaths={expandedPaths}
          onExpandedPathsChange={onExpandedPathsChange}
          onItemClick={onItemClick}
          renderItemActions={renderItemActions}
          getContextMenuItems={getContextMenuItems}
          ariaLabel={t(SkillExplorerI18nKey.FilesTreeAriaLabel)}
        />
      </div>
    </section>
  );
};

export default SkillFilesPanel;
