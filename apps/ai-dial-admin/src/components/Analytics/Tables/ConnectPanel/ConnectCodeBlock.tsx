import { FC } from 'react';

import { CONNECT_SECTION_TITLE_KEY } from '@/src/components/Analytics/Tables/ConnectPanel/constants';
import { ConnectSection } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { getSectionPath } from '@/src/components/Analytics/Tables/ConnectPanel/utils';
import CodeSnippet from '@/src/components/Common/CodeSnippet/CodeSnippet';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  section: ConnectSection;
  labelKey: AnalyticsTablesI18nKey;
  value: string;
}

const ConnectCodeBlock: FC<Props> = ({ section, labelKey, value }) => {
  const t = useI18n();
  const title = t(labelKey);
  const valueLabel = [...getSectionPath(section).map((id) => t(CONNECT_SECTION_TITLE_KEY[id])), title].join(', ');

  return <CodeSnippet title={title} valueLabel={valueLabel} value={value} />;
};

export default ConnectCodeBlock;
