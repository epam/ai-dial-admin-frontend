import { FC, useCallback, useEffect, useState } from 'react';

import { Input, OutlinedButton } from '@epam/ai-dial-ui-kit';
import {
  DialFile,
  DialUploadFileItem,
  FolderDestination,
  FolderDestinationItemIcon,
  FolderDestinationPanel,
} from '@epam/ai-dial-react-file-manager';
import { IconFolderShare } from '@tabler/icons-react';

import { FOLDER_DESTINATION_ROOT_KEY } from '@/src/components/Common/FolderDestination/constants';
import { useFolderDestination } from '@/src/components/Common/FolderDestination/use-folder-destination';
import { getEmptyFile, getValidationMessages, validateCreateFolder } from '@/src/components/Common/FileManager/utils';
import { ROOT_FOLDER } from '@/src/constants/file';
import { ActionMenuOperationI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS, CONTROL_WITH_BUTTON_WIDTH } from '@/src/constants/main-layout';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { AssetListItem } from '@/src/models/dial/asset-list-item';
import { ServerActionResponse } from '@/src/models/server-action';
import { getErrorNotification } from '@/src/utils/notification';
import { addTrailingSlash } from '@/src/utils/url';

interface Props {
  label: string;
  placeholder: string;
  modalTitle: string;
  disabled?: boolean;
  value?: string;
  onChange: (value: string) => void;
  context?: () => AssetsFolderContextReader<AssetListItem>;
  onCreateFolder?: (_: DialUploadFileItem | undefined, folderPath: string) => Promise<ServerActionResponse>;
  shouldAbleToCreateNewFolder?: boolean;
}

const ROOT_PATH = `${ROOT_FOLDER}/`;

const FilePath: FC<Props> = ({
  label,
  placeholder,
  disabled,
  value,
  modalTitle,
  onChange,
  context,
  onCreateFolder,
  shouldAbleToCreateNewFolder = true,
}) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { files, fetchFiles, isFetchingFiles } = context?.() || {};
  const [loadedPaths, setLoadedPaths] = useState(new Set(['']));

  useEffect(() => {
    if (!loadedPaths.has(ROOT_PATH) && fetchFiles) {
      fetchFiles(ROOT_PATH);
      setLoadedPaths(new Set([ROOT_PATH]));
    }
  }, [fetchFiles, loadedPaths]);

  const onFetchFolder = useCallback(
    (path: string) => {
      if (!loadedPaths.has(path)) {
        setLoadedPaths((prev) => new Set(prev).add(path));
        fetchFiles?.(path);
      }
    },
    [loadedPaths, fetchFiles],
  );

  const { root, toFolderPath, toDestinationPath } = useFolderDestination({
    files: files as DialFile[] | undefined,
    isFetching: !!isFetchingFiles,
    onFetchFolder,
    canCreateFolders: shouldAbleToCreateNewFolder && !!onCreateFolder,
  });

  const destination: FolderDestination = { rootKey: FOLDER_DESTINATION_ROOT_KEY, path: toDestinationPath(value ?? '') };

  const onInputChange = (value?: string) => {
    onChange(value || '');
  };

  const onOpenFilePathModal = useCallback(() => {
    setIsModalOpen(true);
  }, [setIsModalOpen]);

  const onCloseFilePathModal = useCallback(() => {
    setIsModalOpen(false);
  }, [setIsModalOpen]);

  const onDestinationChange = useCallback(
    (next: FolderDestination) => onChange(addTrailingSlash(toFolderPath(next.path))),
    [onChange, toFolderPath],
  );

  const onCreateDestinationFolder = useCallback(
    async (_rootKey: string, parentPath: string[], name: string) => {
      try {
        const result = await onCreateFolder?.(getEmptyFile(), toFolderPath([...parentPath, name]));
        if (result && !result.success) {
          showNotification(getErrorNotification(result.errorHeader, result.errorMessage, result.requestId));
          return;
        }
      } catch {
        showNotification(getErrorNotification());
        return;
      }
      const parentFolder = addTrailingSlash(toFolderPath(parentPath));
      fetchFiles?.(parentFolder);
      setLoadedPaths((prev) => new Set(prev).add(parentFolder));
    },
    [fetchFiles, onCreateFolder, showNotification, toFolderPath],
  );

  const onValidateFolderName = useCallback((name: string) => validateCreateFolder(name, t), [t]);

  const messages = getValidationMessages(t);

  return (
    <div className="flex">
      <div className="flex gap-x-2 items-end">
        <div className={CONTROL_WITH_BUTTON_WIDTH}>
          <Input
            id="filePath"
            disabled={disabled}
            value={value}
            onChange={onInputChange}
            placeholder={placeholder}
            labelProps={{ label }}
          />
        </div>
        <OutlinedButton
          disabled={disabled}
          onClick={onOpenFilePathModal}
          label={t(ActionMenuOperationI18nKey.Move_to)}
          iconBefore={<IconFolderShare {...BASE_BUTTON_ICON_PROPS} />}
        />

        <FolderDestinationPanel
          isOpen={isModalOpen}
          onClose={onCloseFilePathModal}
          item={{ title: label, iconKind: FolderDestinationItemIcon.Folder }}
          roots={[root]}
          destination={destination}
          onDestinationChange={onDestinationChange}
          onCreateFolder={onCreateDestinationFolder}
          onValidateFolderName={onValidateFolderName}
          labels={{ title: modalTitle }}
          panelLabels={{
            createFolderEmptyNameError: messages.emptyName,
            createFolderDuplicateNameError: messages.duplicateName,
            createFolderHiddenNameWarning: messages.hiddenItemWarning,
          }}
          action={{ label: t(ButtonsI18nKey.Apply), onClick: onCloseFilePathModal }}
        />
      </div>
    </div>
  );
};

export default FilePath;
