import { useCallback, useMemo, useState } from 'react';

import {
  DialFile,
  DialFileNodeType,
  DialRootFolder,
  FolderDestinationRoot,
  FolderNode,
  fromFolderPathKey,
} from '@epam/ai-dial-react-file-manager';

import { addTrailingSlash } from '@/src/utils/url';
import { FOLDER_DESTINATION_ROOT_KEY } from './constants';
import { FolderDestinationParams, FolderDestinationState } from './models';

const toFolderNodes = (nodes: DialFile[] | undefined, rootDepth: number, hasHidden: boolean): FolderNode[] =>
  (nodes ?? [])
    .filter((node) => node.nodeType === DialFileNodeType.FOLDER && (hasHidden || !node.name.startsWith('.')))
    .map((node) => ({
      path: fromFolderPathKey(node.path).slice(rootDepth),
      name: node.name,
      // An unloaded folder keeps `children` undefined, so the tree does not read it as an empty one.
      children: node.items ? toFolderNodes(node.items, rootDepth, hasHidden) : undefined,
    }));

export const findFolder = (nodes: DialFile[] | undefined, segments: string[]): DialFile | undefined => {
  for (const node of nodes ?? []) {
    const nodeSegments = fromFolderPathKey(node.path);
    if (nodeSegments.length === segments.length && nodeSegments.every((segment, i) => segment === segments[i])) {
      return node;
    }
    if (nodeSegments.length < segments.length && nodeSegments.every((segment, i) => segment === segments[i])) {
      const found = findFolder(node.items, segments);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
};

/**
 * Maps the lazily loaded folder tree of an assets folder context onto the single root the file manager's
 * destination tree renders, and loads a folder the first time the user expands it.
 */
export const useFolderDestination = ({
  files,
  hasHiddenFolders = false,
  isFetching,
  onFetchFolder,
  canCreateFolders = false,
}: FolderDestinationParams): FolderDestinationState => {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());

  const rootFolder = files?.[0] as DialRootFolder | undefined;
  const rootPath = rootFolder?.path ?? '';
  const rootSegments = useMemo(() => fromFolderPathKey(rootPath), [rootPath]);
  const rootLabel = rootFolder?.label ?? rootFolder?.name ?? '';

  const toAbsoluteSegments = useCallback((path: string[]) => [...rootSegments, ...path], [rootSegments]);

  const onExpandedPathsChange = useCallback(
    (paths: Set<string>) => {
      paths.forEach((key) => {
        if (!expandedPaths.has(key)) {
          onFetchFolder(addTrailingSlash(toAbsoluteSegments(fromFolderPathKey(key)).join('/')));
        }
      });
      setExpandedPaths(paths);
    },
    [expandedPaths, onFetchFolder, toAbsoluteSegments],
  );

  const root = useMemo<FolderDestinationRoot>(() => {
    const loadingPaths = new Set<string>();
    if (isFetching) {
      expandedPaths.forEach((key) => {
        if (findFolder(files, toAbsoluteSegments(fromFolderPathKey(key)))?.items == null) {
          loadingPaths.add(key);
        }
      });
    }

    return {
      key: FOLDER_DESTINATION_ROOT_KEY,
      label: rootLabel,
      items: toFolderNodes(
        rootPath ? findFolder(files, rootSegments)?.items : files,
        rootSegments.length,
        hasHiddenFolders,
      ),
      canCreateFolders: canCreateFolders && rootPath !== '',
      expandedPaths,
      onExpandedPathsChange,
      loadingPaths,
    };
  }, [
    canCreateFolders,
    expandedPaths,
    files,
    hasHiddenFolders,
    isFetching,
    onExpandedPathsChange,
    rootLabel,
    rootPath,
    rootSegments,
    toAbsoluteSegments,
  ]);

  const toFolderPath = useCallback((path: string[]) => toAbsoluteSegments(path).join('/'), [toAbsoluteSegments]);

  const toDestinationPath = useCallback(
    (folderPath: string) => {
      const segments = fromFolderPathKey(folderPath);
      const isInsideRoot = rootSegments.every((segment, i) => segments[i] === segment);
      return isInsideRoot ? segments.slice(rootSegments.length) : [];
    },
    [rootSegments],
  );

  return {
    root,
    rootPath,
    toFolderPath,
    toDestinationPath,
    findFolderByPath: (path) => findFolder(files, toAbsoluteSegments(path)),
  };
};
