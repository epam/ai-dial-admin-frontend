import { DropdownItem } from '@epam/ai-dial-ui-kit';
import { IconDatabase, IconFolderPlus, IconUpload } from '@tabler/icons-react';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';

interface AddMenuHandlers {
  onCreateFolder: () => void;
  onUploadFromDevice: () => void;
  onAddFromDialFiles: () => void;
}

/** The three ways to add to a skill, as menu items — shared by the Files header's Add menu and a folder's own menu. */
export const getAddMenuItems = (t: (key: string) => string, handlers: AddMenuHandlers): DropdownItem[] => [
  {
    key: 'create-folder',
    label: t(SkillExplorerI18nKey.CreateFolder),
    icon: <IconFolderPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
    onClick: handlers.onCreateFolder,
  },
  {
    key: 'upload-from-device',
    label: t(SkillExplorerI18nKey.UploadFromDevice),
    icon: <IconUpload {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
    onClick: handlers.onUploadFromDevice,
  },
  {
    key: 'add-from-dial-files',
    label: t(SkillExplorerI18nKey.AddFromDialFiles),
    icon: <IconDatabase {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
    onClick: handlers.onAddFromDialFiles,
  },
];
