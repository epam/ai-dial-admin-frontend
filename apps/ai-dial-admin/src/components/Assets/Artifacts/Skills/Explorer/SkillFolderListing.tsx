'use client';

import { FC, useMemo } from 'react';

import { Breadcrumbs, BreadcrumbsItem, DialItemType, FileName, NoDataContent } from '@epam/ai-dial-ui-kit';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { SkillEntry, SkillEntryKind } from './models';
import { SKILL_ROOT_PATH } from './constants';
import { getEntryName } from './utils';

interface Props {
  /** The folder being listed. */
  folderPath: string;
  entries: SkillEntry[];
  onOpen: (path: string) => void;
}

/** The selected folder: its path as a breadcrumb trail, and its direct files and subfolders with item counts. */
const SkillFolderListing: FC<Props> = ({ folderPath, entries, onOpen }) => {
  const t = useI18n();

  const crumbs = useMemo<BreadcrumbsItem[]>(() => {
    const segments = folderPath.split('/');
    return [
      { label: t(SkillExplorerI18nKey.FilesTitle), onClick: () => onOpen(SKILL_ROOT_PATH) },
      ...segments.map((segment, index) => {
        const path = segments.slice(0, index + 1).join('/');
        return index === segments.length - 1 ? { label: segment } : { label: segment, onClick: () => onOpen(path) };
      }),
    ];
  }, [folderPath, onOpen, t]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <Breadcrumbs
        items={crumbs}
        ariaLabel={t(SkillExplorerI18nKey.BreadcrumbAriaLabel)}
        overflowAriaLabel={t(SkillExplorerI18nKey.BreadcrumbOverflowAriaLabel)}
      />
      {entries.length === 0 ? (
        <NoDataContent
          title={t(SkillExplorerI18nKey.EmptyFolderTitle)}
          description={t(SkillExplorerI18nKey.EmptyFolderDescription)}
        />
      ) : (
        <ul
          aria-label={t(SkillExplorerI18nKey.FolderListingAriaLabel)}
          className="m-0 flex list-none flex-col overflow-hidden rounded-lg border border-tertiary p-0"
        >
          {entries.map((entry) => {
            const isFolder = entry.kind === SkillEntryKind.Folder;
            return (
              <li key={entry.path} className="m-0 p-0">
                <button
                  type="button"
                  onClick={() => onOpen(entry.path)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 border-b border-tertiary bg-transparent px-3 py-2 text-start last:border-b-0 hover:bg-layer-sunken focus-visible:bg-layer-sunken"
                >
                  <FileName
                    name={getEntryName(entry.path)}
                    type={isFolder ? DialItemType.Folder : DialItemType.File}
                    className="min-w-0 flex-1"
                  />
                  {isFolder && (
                    <span className="dial-tiny-text shrink-0 text-secondary">
                      {t(SkillExplorerI18nKey.ItemCount, { count: entry.childCount ?? 0 })}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default SkillFolderListing;
