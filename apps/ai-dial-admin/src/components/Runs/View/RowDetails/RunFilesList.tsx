'use client';

import { FC, useCallback } from 'react';

import {
  DialItemType,
  DIAL_ICON_SIZE,
  DIAL_KIT_ICON_STROKE,
  ElementSize,
  FileIcon,
  StaticIconButton,
} from '@epam/ai-dial-ui-kit';
import { IconDownload } from '@tabler/icons-react';
import classNames from 'classnames';

import { RunFileRef } from '@/src/components/Runs/Details/RowDetails/models';
import { getFileDownloadUrl } from '@/src/components/Runs/Details/RowDetails/utils/file-content';
import { RunsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  files: RunFileRef[];
  selectedHref: string;
  selectedPage?: number;
  onSelect: (file: RunFileRef) => void;
  onSelectPage: (file: RunFileRef, page: number) => void;
}

const rowButtonClassName = (isSelected: boolean) =>
  classNames(
    'flex w-full items-start gap-2 px-3 py-2 rounded text-left dial-small-text text-primary outline-hidden',
    'hover:bg-accent-primary-alpha focus-visible:bg-accent-primary-alpha',
    'focus-visible:outline focus-visible:outline-1 focus-visible:outline-focus',
    isSelected && 'bg-accent-primary-alpha',
  );

const RunFilesList: FC<Props> = ({ files, selectedHref, selectedPage, onSelect, onSelectPage }) => {
  const t = useI18n();

  const onDownload = useCallback((file: RunFileRef) => {
    window.open(getFileDownloadUrl(file), '_blank', 'noopener,noreferrer');
  }, []);

  return (
    <ul className="flex flex-col gap-0.5 w-[329px] shrink-0 overflow-auto" aria-label={t(RunsI18nKey.FilesListLabel)}>
      {files.map((file) => {
        const isSelected = file.href === selectedHref;
        const pages = file.pages && file.pages.length > 1 ? file.pages : null;
        return (
          <li key={file.href} className="flex flex-col gap-0.5">
            <div className="group/file-row relative">
              <button
                type="button"
                onClick={() => onSelect(file)}
                aria-current={isSelected && !pages ? 'true' : undefined}
                className={rowButtonClassName(isSelected && !pages)}
              >
                <FileIcon type={DialItemType.File} name={file.fileName} size={DIAL_ICON_SIZE.MD} decorative />
                <span className="min-w-0 flex-1 break-words pe-6">{file.fileName}</span>
              </button>
              <StaticIconButton
                icon={<IconDownload size={DIAL_ICON_SIZE.SM} stroke={DIAL_KIT_ICON_STROKE} aria-hidden />}
                size={ElementSize.Small}
                className="absolute end-2 top-1/2 -translate-y-1/2 opacity-0 group-hover/file-row:opacity-100 group-focus-within/file-row:opacity-100"
                aria-label={t(RunsI18nKey.DownloadFile, { name: file.fileName })}
                onClick={() => onDownload(file)}
              />
            </div>
            {pages && (
              <ul
                className="flex flex-col gap-0.5 ps-6"
                aria-label={t(RunsI18nKey.FilePagesListLabel, { name: file.fileName })}
              >
                {pages.map((page) => {
                  const isPageSelected = isSelected && selectedPage === page;
                  return (
                    <li key={`${file.href}#page=${page}`}>
                      <button
                        type="button"
                        onClick={() => onSelectPage(file, page)}
                        aria-current={isPageSelected ? 'true' : undefined}
                        className={rowButtonClassName(isPageSelected)}
                      >
                        {t(RunsI18nKey.FilePageLabel, { page })}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default RunFilesList;
