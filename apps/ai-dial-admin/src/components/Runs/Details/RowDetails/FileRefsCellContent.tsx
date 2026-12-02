'use client';

import { FC } from 'react';

import { DialItemType, DIAL_ICON_SIZE, FileIcon } from '@epam/ai-dial-ui-kit';

import { RunFileRef } from '@/src/components/Runs/Details/RowDetails/models';

interface Props {
  files: RunFileRef[];
}

/** In-cell display of file references: type icon + basename per unique file, stacked vertically. */
const FileRefsCellContent: FC<Props> = ({ files }) => (
  <ul className="flex min-w-0 flex-col gap-3">
    {files.map((file) => (
      <li key={file.href} className="flex min-w-0 items-start gap-2">
        <FileIcon type={DialItemType.File} name={file.fileName} size={DIAL_ICON_SIZE.MD} decorative />
        <span className="dial-small-text min-w-0 flex-1 break-words text-primary">{file.fileName}</span>
      </li>
    ))}
  </ul>
);

export default FileRefsCellContent;
