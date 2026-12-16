import { BlobReader, ZipReader } from '@zip.js/zip.js';

import { inferContentTypeFromFileName } from '@/src/utils/files/content-type';
import { StagedFile } from './models';

const MAX_ARCHIVE_BYTES = 25 * 1024 * 1024;
const MAX_ENTRY_BYTES = 10 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const MAX_ENTRIES = 500;

const isSafePath = (path: string): boolean => {
  const segments = path.replace(/\/$/, '').split('/');
  return (
    !!path &&
    !path.startsWith('/') &&
    !path.includes(String.fromCharCode(92)) &&
    !path.includes(String.fromCharCode(0)) &&
    !/^[A-Za-z]:/.test(path) &&
    segments.every((segment) => segment && segment !== '.' && segment !== '..')
  );
};

export const extractSkillArchive = async (archive: File): Promise<StagedFile[]> => {
  if (archive.size > MAX_ARCHIVE_BYTES) {
    throw new Error('Archive exceeds the size limit');
  }
  const reader = new ZipReader(new BlobReader(archive), {
    checkOverlappingEntry: true,
    checkCrc32: true,
    filenameValidation: 'tolerant',
    useWebWorkers: false,
  });
  try {
    const entries = await reader.getEntries();
    if (entries.length > MAX_ENTRIES || entries.some((entry) => entry.symlink || !isSafePath(entry.filename))) {
      throw new Error('Unsafe archive');
    }
    const files = entries.filter((entry) => !entry.directory);
    if (
      !files.length ||
      files.some((entry) => entry.uncompressedSize > MAX_ENTRY_BYTES) ||
      files.reduce((total, entry) => total + entry.uncompressedSize, 0) > MAX_TOTAL_BYTES
    ) {
      throw new Error('Invalid archive size');
    }
    let total = 0;
    const result: StagedFile[] = [];
    for (const entry of files) {
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let size = 0;
      const writable = new WritableStream<Uint8Array<ArrayBuffer>>({
        write(chunk) {
          size += chunk.length;
          total += chunk.length;
          if (size > MAX_ENTRY_BYTES || total > MAX_TOTAL_BYTES) {
            throw new Error('Archive expands beyond the size limit');
          }
          chunks.push(chunk);
        },
      });
      await entry.getData({ writable });
      const name = entry.filename.split('/').pop() || entry.filename;
      result.push({ path: entry.filename, file: new File(chunks, name, { type: inferContentTypeFromFileName(name) }) });
    }
    return result;
  } finally {
    await reader.close();
  }
};
