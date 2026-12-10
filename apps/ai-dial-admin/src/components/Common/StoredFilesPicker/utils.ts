import { ApiRoute } from '@/src/constants/api-routes';
import { getFolderNameAndPath } from '@/src/utils/files/path';

/** Downloads one stored file (`<bucket>/<path>`) into a `File` that can be staged like a device upload. */
export const downloadStoredFile = async (path: string): Promise<File> => {
  const response = await fetch(`${ApiRoute.FilesDownload}?path=${encodeURIComponent(path)}`);
  if (!response.ok) {
    throw new Error(`Download failed with status ${response.status}`);
  }
  const blob = await response.blob();
  return new File([blob], getFolderNameAndPath(path).name, { type: blob.type });
};
