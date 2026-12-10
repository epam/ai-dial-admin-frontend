'use client';

import { FC, useCallback, useState } from 'react';

import { Popup, PopupSize } from '@epam/ai-dial-ui-kit';

import EntitySelectManager from '@/src/components/Common/EntitySelectInput/EntitySelectManager';
import { EntitySelectType } from '@/src/components/Common/EntitySelectInput/models';
import { getFormPopupButtons } from '@/src/components/Common/FormPopup/utils';
import { downloadStoredFile } from '@/src/components/Common/StoredFilesPicker/utils';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { FileFolderProvider } from '@/src/context/assets/FileFolderContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { getErrorNotification } from '@/src/utils/notification';

interface Props {
  isOpen: boolean;
  header: string;
  /** Shown as a notification when a picked file cannot be downloaded. */
  errorMessage: string;
  /** Unique per use, so two pickers never share a portal. */
  portalId: string;
  onClose: () => void;
  /** Receives copies of the picked files, to be validated and staged like any file added from the device. */
  onPick: (files: File[]) => void;
}

/**
 * A popup over the file browser with multi-selection, for adding stored files to something that keeps copies
 * (a project's context, a skill's bundle). The bytes are fetched here and handed over as `File`s, so the stored
 * files stay where they are and the same limits apply as for a file added from the device.
 */
const StoredFilesPicker: FC<Props> = ({ isOpen, header, errorMessage, portalId, onClose, onPick }) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const [selectedPaths, setSelectedPaths] = useState<string[]>([]);
  const [isPicking, setIsPicking] = useState(false);

  const onCancel = useCallback(() => {
    // A cancelled pick must not survive into the next open: the browser would not show it as selected.
    setSelectedPaths([]);
    onClose();
  }, [onClose]);

  const onConfirm = useCallback(async () => {
    setIsPicking(true);
    try {
      const files = await Promise.all(selectedPaths.map(downloadStoredFile));
      setSelectedPaths([]);
      onPick(files);
      onClose();
    } catch {
      showNotification(getErrorNotification(errorMessage));
    } finally {
      setIsPicking(false);
    }
  }, [errorMessage, onClose, onPick, selectedPaths, showNotification]);

  return (
    // Own provider so the popup's folder state is isolated from the Files page.
    <FileFolderProvider>
      <Popup
        header={header}
        portalId={portalId}
        open={isOpen}
        onClose={onCancel}
        className="md:h-[800px]"
        size={PopupSize.Lg}
        mainButtons={getFormPopupButtons({
          cancelLabel: t(ButtonsI18nKey.Cancel),
          submitLabel: t(ButtonsI18nKey.Confirm),
          isSubmitDisabled: selectedPaths.length === 0 || isPicking,
          onCancel,
          onSubmit: () => void onConfirm(),
        })}
      >
        <div className="size-full min-h-0 overflow-hidden">
          <EntitySelectManager
            entityType={EntitySelectType.File}
            value=""
            isModalOpen={isOpen}
            onChangeSelectedPaths={setSelectedPaths}
          />
        </div>
      </Popup>
    </FileFolderProvider>
  );
};

export default StoredFilesPicker;
