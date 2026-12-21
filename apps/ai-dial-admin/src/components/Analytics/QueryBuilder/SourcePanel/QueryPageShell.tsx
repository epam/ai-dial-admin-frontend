'use client';

import { FC, ReactNode } from 'react';

import SourcePanel from '@/src/components/Analytics/QueryBuilder/SourcePanel/SourcePanel';
import { SourcePanelTab } from '@/src/components/Analytics/QueryBuilder/SourcePanel/models';
import ListingSurface from '@/src/components/Common/ListingSurface/ListingSurface';
import PageHeader from '@/src/components/Common/PageHeader/PageHeader';
import HelpButton from '@/src/components/Header/HelpButton/HelpButton';
import { MenuI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  currentTable?: string;
  currentQueryId?: string;
  children: ReactNode;
}

const QueryPageShell: FC<Props> = ({ currentTable, currentQueryId, children }) => {
  const t = useI18n();

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <PageHeader title={t(MenuI18nKey.Queries)} help={<HelpButton isPageHeader />} />
      <ListingSurface className="flex py-6 pl-6">
        <SourcePanel
          defaultTab={currentQueryId ? SourcePanelTab.Queries : SourcePanelTab.Tables}
          currentTable={currentTable}
          currentQueryId={currentQueryId}
        />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col pl-6">{children}</div>
      </ListingSurface>
    </div>
  );
};

export default QueryPageShell;
