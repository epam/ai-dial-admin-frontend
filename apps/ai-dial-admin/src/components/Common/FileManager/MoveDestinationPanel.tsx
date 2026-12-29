'use client';

import { FC, useCallback, useMemo, useState } from 'react';

import {
  DestinationFolderMode,
  DialDestinationRequest,
  DialFile,
  DialFileNodeType,
  DialUploadFileItem,
  FolderDestination,
  FolderDestinationItemIcon,
  FolderDestinationPanel,
} from '@epam/ai-dial-react-file-manager';

import { FOLDER_DESTINATION_ROOT_KEY } from '@/src/components/Common/FolderDestination/constants';
import { useFolderDestination } from '@/src/components/Common/FolderDestination/use-folder-destination';
import { ActionMenuOperationI18nKey, FileManagerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { addTrailingSlash } from '@/src/utils/url';
import { ApplicationRoute } from '@/src/types/routes';
import { MAX_FOLDER_NESTING_DEPTH } from './constants';
import { getEmptyFile, getValidationMessages, validateCreateFolder } from './utils';

interface Props {
  request: DialDestinationRequest;
  files?: DialFile[];
  hasHiddenFolders: boolean;
  isFetching: boolean;
  view?: ApplicationRoute;
  onFetchFolder: (path: string) => void;
  onCreateFolder?: (file: DialUploadFileItem | undefined, folderPath: string) => Promise<void>;
  onNestingDepthExceeded: () => void;
  onClose: () => void;
}

const withoutTrailingSlash = (path: string) => path.replace(/\/+$/, '');

const isSameOrInside = (path: string, parent: string) => path === parent || path.startsWith(`${parent}/`);

const MoveDestinationPanel: FC<Props> = ({
  request,
  files,
  hasHiddenFolders,
  isFetching,
  view,
  onFetchFolder,
  onCreateFolder,
  onNestingDepthExceeded,
  onClose,
}) => {
  const t = useI18n();
  const { root, rootPath, toFolderPath, toDestinationPath, findFolderByPath } = useFolderDestination({
    files,
    hasHiddenFolders,
    isFetching,
    onFetchFolder,
    canCreateFolders: !!onCreateFolder,
  });
  const [destination, setDestination] = useState<FolderDestination>(() => ({
    rootKey: FOLDER_DESTINATION_ROOT_KEY,
    path: toDestinationPath(request.sourceFolder),
  }));

  const isMove = request.mode === DestinationFolderMode.Move;
  const sourceFolder = withoutTrailingSlash(request.sourceFolder);
  const movedFolders = useMemo(
    () =>
      request.items
        .filter((item) => item.nodeType === DialFileNodeType.FOLDER)
        .map((item) => withoutTrailingSlash(item.path)),
    [request.items],
  );

  const getDisabledReason = useCallback(
    ({ path }: FolderDestination) => {
      const folderPath = toFolderPath(path);
      if (movedFolders.some((moved) => isSameOrInside(folderPath, moved))) {
        return t(isMove ? FileManagerI18nKey.MoveIntoItselfUnavailable : FileManagerI18nKey.CopyIntoItselfUnavailable);
      }
      if (folderPath === sourceFolder) {
        return t(
          isMove ? FileManagerI18nKey.MoveToSourceFolderUnavailable : FileManagerI18nKey.CopyToSourceFolderUnavailable,
        );
      }
      return undefined;
    },
    [isMove, movedFolders, sourceFolder, t, toFolderPath],
  );

  const canCreateFolderIn = useCallback(({ path }: FolderDestination) => path.length < MAX_FOLDER_NESTING_DEPTH, []);

  const onCreateDestinationFolder = useCallback(
    async (rootKey: string, parentPath: string[], name: string) => {
      if (!canCreateFolderIn({ rootKey, path: parentPath })) {
        onNestingDepthExceeded();
        return;
      }
      await onCreateFolder?.(getEmptyFile(), toFolderPath([...parentPath, name]));
    },
    [canCreateFolderIn, onCreateFolder, onNestingDepthExceeded, toFolderPath],
  );

  const isRootlessRootSelected = rootPath === '' && destination.path.length === 0;

  const onValidateFolderName = useCallback((name: string) => validateCreateFolder(name, t, view), [t, view]);

  const onConfirmDestination = useCallback(() => {
    request.confirm(addTrailingSlash(toFolderPath(destination.path)), findFolderByPath(destination.path)?.items);
    onClose();
  }, [destination.path, findFolderByPath, onClose, request, toFolderPath]);

  const onCancelDestination = useCallback(() => {
    request.cancel();
    onClose();
  }, [onClose, request]);

  const messages = getValidationMessages(t, view);
  const itemsCount = request.items.length;
  const [firstItem] = request.items;

  return (
    <FolderDestinationPanel
      isOpen
      onClose={onCancelDestination}
      item={{
        title: itemsCount === 1 ? firstItem.name : `${itemsCount} ${t(FileManagerI18nKey.Items).toLowerCase()}`,
        iconKind:
          itemsCount === 1 && firstItem.nodeType === DialFileNodeType.FOLDER
            ? FolderDestinationItemIcon.Folder
            : FolderDestinationItemIcon.File,
      }}
      roots={[root]}
      destination={destination}
      onDestinationChange={setDestination}
      onCreateFolder={onCreateDestinationFolder}
      getDisabledReason={getDisabledReason}
      canCreateFolderIn={canCreateFolderIn}
      onValidateFolderName={onValidateFolderName}
      labels={{
        title:
          itemsCount === 1
            ? t(isMove ? FileManagerI18nKey.MoveItem : FileManagerI18nKey.CopyItem, { item: firstItem.name })
            : t(isMove ? FileManagerI18nKey.MoveItems : FileManagerI18nKey.CopyItems, { count: itemsCount }),
      }}
      panelLabels={{
        createFolderEmptyNameError: messages.emptyName,
        createFolderDuplicateNameError: messages.duplicateName,
        createFolderHiddenNameWarning: messages.hiddenItemWarning,
      }}
      action={{
        label: t(isMove ? ActionMenuOperationI18nKey.Move_to : ActionMenuOperationI18nKey.Copy_to),
        isDisabled: isRootlessRootSelected || getDisabledReason(destination) != null,
        onClick: onConfirmDestination,
      }}
    />
  );
};

export default MoveDestinationPanel;
