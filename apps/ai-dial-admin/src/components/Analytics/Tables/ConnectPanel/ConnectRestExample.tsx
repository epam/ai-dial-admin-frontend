import { FC } from 'react';

import ConnectCodeBlock from '@/src/components/Analytics/Tables/ConnectPanel/ConnectCodeBlock';
import { ConnectSection } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  section: ConnectSection;
  labelKey: AnalyticsTablesI18nKey;
  endpointSnippet: string;
  snippet: string;
  isBaseUrlPlaceholder: boolean;
}

const ConnectRestExample: FC<Props> = ({ section, labelKey, endpointSnippet, snippet, isBaseUrlPlaceholder }) => {
  const t = useI18n();

  return (
    <>
      <ConnectCodeBlock section={section} labelKey={AnalyticsTablesI18nKey.ConnectShellBlock} value={endpointSnippet} />
      {isBaseUrlPlaceholder && <p className="text-warning">{t(AnalyticsTablesI18nKey.ConnectBaseUrlHint)}</p>}
      <ConnectCodeBlock section={section} labelKey={labelKey} value={snippet} />
    </>
  );
};

export default ConnectRestExample;
