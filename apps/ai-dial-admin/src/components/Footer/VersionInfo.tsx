import { Dispatch, FC, SetStateAction, useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';

import { IconButton } from '@epam/ai-dial-ui-kit';
import { IconPencilMinus } from '@tabler/icons-react';

import { useI18n } from '@/src/locales/client';
import { CoreSyncI18nKey, CoreVersionModalI18nKey } from '@/src/constants/i18n';
import { CoreVersions } from '@/src/models/core-version';
import VersionModal from './Modals/VersionModal';
import { setCoreVersion } from '@/src/app/actions';
import { getCoreVersionElement } from './utils';
interface Props {
  beVersion: string | null;
  coreVersions?: CoreVersions;
  onChangeCoreVersion: Dispatch<SetStateAction<CoreVersions | undefined>>;
  isOnlyFE?: boolean;
}

const VersionInfo: FC<Props> = ({ beVersion, coreVersions, onChangeCoreVersion, isOnlyFE }) => {
  const t = useI18n();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const coreVersion = useMemo(() => {
    if (coreVersions) {
      return getCoreVersionElement(coreVersions, t);
    }
  }, [coreVersions, t]);

  const onApply = useCallback(
    (version: string, isDefault: boolean) => {
      if (isDefault) {
        setCoreVersion(void 0);
        onChangeCoreVersion({ ...coreVersions, manuallySetVersion: void 0 });
      } else {
        setCoreVersion(version);
        onChangeCoreVersion({ ...coreVersions, manuallySetVersion: version });
      }
      setIsModalOpen(false);
    },
    [coreVersions, onChangeCoreVersion],
  );

  return (
    <div className="flex shrink-0 items-center whitespace-nowrap text-secondary dial-tiny-text">
      <span className="mr-1">Admin: [FE]{process.env.NEXT_PUBLIC_APP_VERSION}</span>
      {isOnlyFE ? (
        <span className="mr-1 flex flex-row">
          {t(CoreSyncI18nKey.Core)}: {coreVersion}
        </span>
      ) : (
        <>
          <span>[BE]{beVersion}</span>
          <span className="inline-block w-px h-[14px] mx-1 bg-control-disable-primary"></span>
          <span className="flex">
            {t(CoreSyncI18nKey.Core)}:
            <span className="flex flex-row items-center hover:text-accent group/version">
              {coreVersion}
              <IconButton
                disabled={!coreVersions}
                aria-label={t(CoreVersionModalI18nKey.Title)}
                className="size-auto"
                icon={
                  <IconPencilMinus
                    size={14}
                    className="text-primary ml-2 group-hover/version:text-accent"
                    aria-hidden
                  />
                }
                onClick={() => setIsModalOpen(true)}
              />
            </span>
          </span>
        </>
      )}
      {isModalOpen &&
        createPortal(
          <VersionModal
            coreVersions={coreVersions}
            isModalOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onApply={onApply}
          />,
          document.body,
        )}
    </div>
  );
};

export default VersionInfo;
