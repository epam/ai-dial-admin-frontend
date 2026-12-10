import { DialFile, FolderDestinationRoot } from '@epam/ai-dial-react-file-manager';

export interface FolderDestinationParams {
  files?: DialFile[];
  hasHiddenFolders?: boolean;
  isFetching: boolean;
  /** Called with the absolute, slash-terminated path of a folder the user expanded. */
  onFetchFolder: (path: string) => void;
  canCreateFolders?: boolean;
}

export interface FolderDestinationState {
  root: FolderDestinationRoot;
  rootPath: string;
  /** Absolute folder path, without a trailing slash, of a path inside the root. */
  toFolderPath: (path: string[]) => string;
  /** Path inside the root of an absolute folder path; a folder outside the root maps to the root. */
  toDestinationPath: (folderPath: string) => string[];
  findFolderByPath: (path: string[]) => DialFile | undefined;
}
