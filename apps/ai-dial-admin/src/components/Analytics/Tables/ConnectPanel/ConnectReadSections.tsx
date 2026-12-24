import { FC } from 'react';

import ConnectCodeBlock from '@/src/components/Analytics/Tables/ConnectPanel/ConnectCodeBlock';
import ConnectHeading from '@/src/components/Analytics/Tables/ConnectPanel/ConnectHeading';
import ConnectRestExample from '@/src/components/Analytics/Tables/ConnectPanel/ConnectRestExample';
import ConnectSubsection from '@/src/components/Analytics/Tables/ConnectPanel/ConnectSubsection';
import {
  ConnectEnrichmentRead,
  ConnectSection,
  ConnectSnippets,
  RegisterHeading,
} from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  snippets: ConnectSnippets;
  isBaseUrlPlaceholder: boolean;
  isFlightUriPlaceholder: boolean;
  enrichment?: ConnectEnrichmentRead;
  registerHeading: RegisterHeading;
}

const ConnectReadSections: FC<Props> = ({
  snippets,
  isBaseUrlPlaceholder,
  isFlightUriPlaceholder,
  enrichment,
  registerHeading,
}) => {
  const t = useI18n();

  return (
    <section className="flex flex-col gap-6">
      <ConnectHeading id={ConnectSection.ReadData} registerHeading={registerHeading} />

      <ConnectSubsection id={ConnectSection.ReadAccess} registerHeading={registerHeading}>
        <p>{t(AnalyticsTablesI18nKey.ConnectReadScope)}</p>
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.ReadPython} registerHeading={registerHeading}>
        {enrichment && (
          <p>
            {t(AnalyticsTablesI18nKey.ConnectEnrichmentColumns, {
              name: enrichment.name,
              source: enrichment.sourceTable,
            })}
          </p>
        )}
        <ConnectRestExample
          section={ConnectSection.ReadPython}
          labelKey={AnalyticsTablesI18nKey.ConnectPythonBlock}
          endpointSnippet={snippets.restEndpoint}
          snippet={snippets.pythonRead}
          isBaseUrlPlaceholder={isBaseUrlPlaceholder}
        />
        <p>{t(AnalyticsTablesI18nKey.ConnectRestLimits)}</p>
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.ReadCurl} registerHeading={registerHeading}>
        <ConnectRestExample
          section={ConnectSection.ReadCurl}
          labelKey={AnalyticsTablesI18nKey.ConnectCurlBlock}
          endpointSnippet={snippets.restEndpoint}
          snippet={snippets.curlRead}
          isBaseUrlPlaceholder={isBaseUrlPlaceholder}
        />
        <p>{t(AnalyticsTablesI18nKey.ConnectRestLimits)}</p>
      </ConnectSubsection>

      <ConnectSubsection id={ConnectSection.ReadFlight} registerHeading={registerHeading}>
        <p>{t(AnalyticsTablesI18nKey.ConnectFlightHint)}</p>
        <ConnectCodeBlock
          section={ConnectSection.ReadFlight}
          labelKey={AnalyticsTablesI18nKey.ConnectShellBlock}
          value={snippets.flightInstall}
        />
        {isFlightUriPlaceholder && <p className="text-warning">{t(AnalyticsTablesI18nKey.ConnectFlightUriHint)}</p>}
        <ConnectCodeBlock
          section={ConnectSection.ReadFlight}
          labelKey={AnalyticsTablesI18nKey.ConnectPythonBlock}
          value={snippets.flightRead}
        />
        <p>{t(AnalyticsTablesI18nKey.ConnectFlightLimits)}</p>
        <p>{t(AnalyticsTablesI18nKey.ConnectFlightReadOnly)}</p>
      </ConnectSubsection>
    </section>
  );
};

export default ConnectReadSections;
