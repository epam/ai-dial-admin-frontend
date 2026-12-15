'use client';

import { FC } from 'react';
import FolderList from '@/src/components/Common/FolderList/FolderList';
import ListingSurface from '@/src/components/Common/ListingSurface/ListingSurface';
import PageHeader from '@/src/components/Common/PageHeader/PageHeader';
import { MenuI18nKey } from '@/src/constants/i18n';
import { useAppContext } from '@/src/context/AppContext';
import { useRuleFolder } from '@/src/context/RuleFolderContext';
import { useI18n } from '@/src/locales/client';
import FolderInfo from './FolderInfo';
import NewUnitButton from './NewUnitButton';
import { useIsReadOnlyAdmin } from '@/src/hooks/use-is-read-only-admin';
interface Props {
  initialPath?: string;
}

const FoldersStorage: FC<Props> = ({ initialPath }) => {
  const isReadOnlyAdmin = useIsReadOnlyAdmin();
  const { isUnitMode } = useAppContext();
  const t = useI18n();
  return (
    <div className="flex size-full min-h-0 flex-col">
      <PageHeader title={t(MenuI18nKey.FoldersStorage)}>
        {!isReadOnlyAdmin && !isUnitMode && <NewUnitButton />}
      </PageHeader>
      <ListingSurface isSplit className="flex gap-px overflow-hidden">
        <aside className="min-h-0 w-[360px] shrink-0 rounded-tl-xl bg-layer-raised-subtle py-4 px-3 shadow-md">
          <FolderList context={useRuleFolder} initialPath={initialPath} />
        </aside>
        <div className="min-h-0 min-w-0 flex-1 bg-layer-raised-subtle px-6 py-4 shadow-md">
          <FolderInfo isReadonly={isReadOnlyAdmin} />
        </div>
      </ListingSurface>
    </div>
  );
};

export default FoldersStorage;
