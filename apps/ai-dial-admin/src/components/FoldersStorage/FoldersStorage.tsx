'use client';

import { FC } from 'react';
import FolderList from '@/src/components/Common/FolderList/FolderList';
import ListPage from '@/src/components/Common/PageTemplates/ListPage';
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
    <ListPage
      title={t(MenuI18nKey.FoldersStorage)}
      hasHelp={false}
      actions={!isReadOnlyAdmin && !isUnitMode && <NewUnitButton />}
      bodyClassName="flex overflow-hidden"
    >
      <aside className="min-h-0 w-[360px] shrink-0 border-r border-tertiary py-4 px-3">
        <FolderList context={useRuleFolder} initialPath={initialPath} />
      </aside>
      <div className="min-h-0 min-w-0 flex-1 px-6 py-4">
        <FolderInfo isReadonly={isReadOnlyAdmin} />
      </div>
    </ListPage>
  );
};

export default FoldersStorage;
