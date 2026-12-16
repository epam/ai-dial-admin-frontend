'use client';

import { FC, useMemo } from 'react';

import { ButtonAppearance, ButtonDropdown, ButtonVariant, ElementSize } from '@epam/ai-dial-ui-kit';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { getAddMenuItems } from './add-menu-items';

interface Props {
  onCreateFolder: () => void;
  onUploadFromDevice: () => void;
  onAddFromDialFiles: () => void;
  onImportArchive: () => void;
}

/** The Files header's Add menu. Where the action lands (selected folder or root) is the caller's to decide. */
const SkillAddMenu: FC<Props> = ({ onCreateFolder, onUploadFromDevice, onAddFromDialFiles, onImportArchive }) => {
  const t = useI18n();

  const items = useMemo(
    () => getAddMenuItems(t, { onCreateFolder, onUploadFromDevice, onAddFromDialFiles, onImportArchive }),
    [onCreateFolder, onUploadFromDevice, onAddFromDialFiles, onImportArchive, t],
  );

  return (
    <ButtonDropdown
      label={t(SkillExplorerI18nKey.AddMenuLabel)}
      variant={ButtonVariant.Neutral}
      appearance={ButtonAppearance.Solid}
      size={ElementSize.Small}
      items={items}
    />
  );
};

export default SkillAddMenu;
